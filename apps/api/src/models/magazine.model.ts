
import mongoose, {
  Schema,
  type Document,
  type Model,
} from "mongoose";

export type MagazineStatus =
  | "draft"
  | "processing"
  | "ready"
  | "published"
  | "failed";

export interface IMagazine extends Document {
  title: string;
  description?: string;
  owner: mongoose.Types.ObjectId;
  status: MagazineStatus;
  slug?: string;
  publishedAt?: Date;
  pdfUrl?: string;
  coverImageUrl?: string;
  pages: {
    pageNumber: number;
    imageUrl: string;
  }[];
  pageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const magazineSchema = new Schema<IMagazine>(
  {
    title: {
      type: String,
      required: [true, "Magazine title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },

    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["draft", "processing", "ready", "published", "failed"],
      default: "draft",
      index: true,
    },

    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },

    publishedAt: {
      type: Date,
    },

    pdfUrl: {
      type: String,
      trim: true,
    },

    coverImageUrl: {
      type: String,
      trim: true,
    },

    pages: {
      type: [
        {
          pageNumber: {
            type: Number,
            required: true,
            min: 1,
          },

          imageUrl: {
            type: String,
            required: true,
            trim: true,
          },
        },
      ],
      default: [],
    },

    pageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Magazine: Model<IMagazine> =
  mongoose.models.Magazine ||
  mongoose.model<IMagazine>("Magazine", magazineSchema);

export default Magazine;
