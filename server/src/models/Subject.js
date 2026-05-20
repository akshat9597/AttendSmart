import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    totalClasses: {
      type: Number,
      required: true,
      min: 0
    },
    attendedClasses: {
      type: Number,
      required: true,
      min: 0
    },
    requiredPercentage: {
      type: Number,
      default: 75,
      min: 1,
      max: 100
    }
  },
  { timestamps: true }
);

subjectSchema.pre("validate", function clampAttendance(next) {
  if (this.attendedClasses > this.totalClasses) {
    this.invalidate(
      "attendedClasses",
      "Classes attended cannot be greater than total classes conducted."
    );
  }

  next();
});

export default mongoose.model("Subject", subjectSchema);
