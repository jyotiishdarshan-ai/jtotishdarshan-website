import { Schema, type SchemaDefinition } from "mongoose";

/** Embedded Cloudinary file: public_id + secure_url, so files can be replaced or deleted cleanly. */
export const mediaField = new Schema(
  {
    publicId: { type: String, default: "" },
    url: { type: String, required: true },
    resourceType: { type: String, enum: ["image", "video", "raw"], default: "image" },
    deliveryType: { type: String, enum: ["upload", "authenticated"], default: "upload" },
    format: String,
    width: Number,
    height: Number,
    bytes: Number,
    alt: String,
  },
  { _id: false },
);
export const media = { type: mediaField, default: null };

export const seo = {
  type: new Schema(
    { title: { type: String, default: "" }, description: { type: String, default: "" }, ogImage: media },
    { _id: false },
  ),
  default: () => ({ title: "", description: "", ogImage: null }),
};

export const faqList = {
  type: [new Schema({ question: { type: String, required: true }, answer: { type: String, required: true } }, { _id: false })],
  default: [],
};

export const slug = { type: String, required: true, trim: true, lowercase: true } as const;
export const str = { type: String, default: "", trim: true } as const;
export const status = { type: String, enum: ["draft", "published"], default: "draft", index: true } as const;

export const build = (definition: SchemaDefinition) => new Schema(definition, { timestamps: true });
