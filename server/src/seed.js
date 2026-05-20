import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import Subject from "./models/Subject.js";

dotenv.config();

const sampleSubjects = [
  {
    userId: "student",
    name: "Data Structures",
    totalClasses: 42,
    attendedClasses: 36,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Database Management Systems",
    totalClasses: 38,
    attendedClasses: 27,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Computer Networks",
    totalClasses: 35,
    attendedClasses: 22,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Operating Systems",
    totalClasses: 40,
    attendedClasses: 32,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Software Engineering",
    totalClasses: 30,
    attendedClasses: 24,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Artificial Intelligence",
    totalClasses: 28,
    attendedClasses: 23,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Machine Learning",
    totalClasses: 32,
    attendedClasses: 21,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Web Technologies",
    totalClasses: 26,
    attendedClasses: 22,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Cloud Computing",
    totalClasses: 24,
    attendedClasses: 17,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Cyber Security",
    totalClasses: 31,
    attendedClasses: 29,
    requiredPercentage: 80
  },
  {
    userId: "student",
    name: "Discrete Mathematics",
    totalClasses: 36,
    attendedClasses: 25,
    requiredPercentage: 75
  },
  {
    userId: "student",
    name: "Professional Ethics",
    totalClasses: 18,
    attendedClasses: 16,
    requiredPercentage: 70
  }
];

try {
  await connectDB();
  await Subject.deleteMany({
    $or: [{ userId: "student" }, { userId: { $exists: false } }]
  });
  await Subject.insertMany(sampleSubjects);
  console.log(`Seeded ${sampleSubjects.length} sample subjects`);
  process.exit(0);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
