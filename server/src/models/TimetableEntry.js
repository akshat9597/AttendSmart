import mongoose from "mongoose";

const timetableEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    day: {
      type: String,
      required: true,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ]
    },
    subjectName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    order: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

export default mongoose.model("TimetableEntry", timetableEntrySchema);
