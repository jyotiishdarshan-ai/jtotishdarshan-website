import "server-only";
import { compare, hash } from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/lib/auth.config";
import { connectDB } from "@/lib/db";
import { allowRequest, ipFrom } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/forms";
import { User } from "@/models";
import type { Role } from "@/types";

class TooManyAttempts extends CredentialsSignin {
  code = "too_many";
}

// Compared against when the account does not exist, so both cases take equally long.
const decoyHash = hash("no-such-account", 12);

/** Student and admin logins are separate: each accepts only accounts with its own role. */
const passwordLogin = (role: Role) =>
  Credentials({
    id: role,
    credentials: { email: {}, password: {} },
    async authorize(raw, request) {
      const parsed = loginSchema.safeParse(raw);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;

      // Counted per role, so failed tries on the public login cannot lock the admin out.
      const [ipOk, accountOk] = await Promise.all([
        allowRequest(`login-ip-${role}`, ipFrom(request.headers), 20, 900),
        allowRequest(`login-account-${role}`, email, 8, 900),
      ]);
      if (!ipOk || !accountOk) throw new TooManyAttempts();

      await connectDB();
      const user = await User.findOne({ email, role }).select("+passwordHash").lean();
      const valid = await compare(password, user?.passwordHash ?? (await decoyHash));
      if (!user || !valid || !user.active) return null;
      return { id: String(user._id), name: user.name, email: user.email, role: user.role };
    },
  });

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [passwordLogin("student"), passwordLogin("admin")],
});
