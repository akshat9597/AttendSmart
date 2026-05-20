import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleGauge,
  Clock3,
  Database,
  Edit3,
  Filter,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Layers3,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  UserMinus,
  WifiOff,
  X,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { authApi, importApi, subjectApi, timetableApi } from "./api";
import { calculateAttendance, statusFor } from "./utils/attendance";

const emptyForm = {
  name: "",
  totalClasses: "",
  attendedClasses: "",
  requiredPercentage: 75
};

const emptyTimetableForm = {
  day: "Monday",
  subjectName: ""
};

const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const timetableSlots = [
  "Period 1",
  "Period 2",
  "Period 3",
  "Period 4",
  "Period 5",
  "Period 6",
  "Period 7",
  "Period 8"
];

const attendanceChoiceDelta = {
  attended: { total: 1, attended: 1 },
  missed: { total: 1, attended: 0 },
  cancelled: { total: 0, attended: 0 },
  "": { total: 0, attended: 0 }
};

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "subjects", label: "Subjects", icon: ListChecks },
  { id: "timetable", label: "Timetable", icon: CalendarCheck2 },
  { id: "calendar", label: "Calendar", icon: CalendarRange },
  { id: "planner", label: "Date Planner", icon: CalendarDays },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "account", label: "Account", icon: Settings },
  { id: "help", label: "Help", icon: HelpCircle }
];

const statusStyles = {
  Safe: {
    icon: CheckCircle2,
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    text: "text-emerald-700",
    bar: "bg-emerald-500",
    border: "border-emerald-200",
    card: "from-emerald-50 to-white"
  },
  Warning: {
    icon: AlertTriangle,
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    text: "text-amber-700",
    bar: "bg-amber-500",
    border: "border-amber-200",
    card: "from-amber-50 to-white"
  },
  Shortage: {
    icon: XCircle,
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    text: "text-rose-700",
    bar: "bg-rose-500",
    border: "border-rose-200",
    card: "from-rose-50 to-white"
  }
};

const fallbackSubjects = [
  {
    _id: "sample-1",
    name: "Data Structures",
    totalClasses: 42,
    attendedClasses: 36,
    requiredPercentage: 75
  },
  {
    _id: "sample-2",
    name: "Database Management Systems",
    totalClasses: 38,
    attendedClasses: 27,
    requiredPercentage: 75
  },
  {
    _id: "sample-3",
    name: "Computer Networks",
    totalClasses: 35,
    attendedClasses: 22,
    requiredPercentage: 75
  },
  {
    _id: "sample-4",
    name: "Operating Systems",
    totalClasses: 40,
    attendedClasses: 32,
    requiredPercentage: 75
  },
  {
    _id: "sample-5",
    name: "Software Engineering",
    totalClasses: 30,
    attendedClasses: 24,
    requiredPercentage: 75
  },
  {
    _id: "sample-6",
    name: "Artificial Intelligence",
    totalClasses: 28,
    attendedClasses: 23,
    requiredPercentage: 75
  },
  {
    _id: "sample-7",
    name: "Machine Learning",
    totalClasses: 32,
    attendedClasses: 21,
    requiredPercentage: 75
  },
  {
    _id: "sample-8",
    name: "Web Technologies",
    totalClasses: 26,
    attendedClasses: 22,
    requiredPercentage: 75
  },
  {
    _id: "sample-9",
    name: "Cloud Computing",
    totalClasses: 24,
    attendedClasses: 17,
    requiredPercentage: 75
  },
  {
    _id: "sample-10",
    name: "Cyber Security",
    totalClasses: 31,
    attendedClasses: 29,
    requiredPercentage: 80
  },
  {
    _id: "sample-11",
    name: "Discrete Mathematics",
    totalClasses: 36,
    attendedClasses: 25,
    requiredPercentage: 75
  },
  {
    _id: "sample-12",
    name: "Professional Ethics",
    totalClasses: 18,
    attendedClasses: 16,
    requiredPercentage: 70
  }
];

function storageKeyForUser(userId, key) {
  return `attendSmart:${userId}:${key}`;
}

function readScopedJson(userId, key, fallbackValue) {
  if (!userId) return fallbackValue;

  try {
    const rawValue = localStorage.getItem(storageKeyForUser(userId, key));
    return rawValue ? JSON.parse(rawValue) : fallbackValue;
  } catch {
    return fallbackValue;
  }
}

function writeScopedJson(userId, key, value) {
  if (!userId) return;
  localStorage.setItem(storageKeyForUser(userId, key), JSON.stringify(value));
}

function decorateSubject(subject) {
  const metrics =
    subject.attendancePercentage === undefined
      ? calculateAttendance(subject)
      : {
          attendancePercentage: subject.attendancePercentage,
          classesNeeded: subject.classesNeeded,
          classesCanBunk: subject.classesCanBunk
        };
  const status =
    subject.status ||
    statusFor(metrics.attendancePercentage, subject.requiredPercentage);

  return {
    ...subject,
    ...metrics,
    status,
    gap: Number(
      (metrics.attendancePercentage - Number(subject.requiredPercentage || 75)).toFixed(2)
    )
  };
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function startOfDay(date) {
  const nextDate = new Date(date);
  nextDate.setHours(0, 0, 0, 0);

  return nextDate;
}

function countScheduledClassesUntil(entries, targetDate, subjectName) {
  const endDate = startOfDay(new Date(`${targetDate}T00:00:00`));
  const startDate = startOfDay(new Date());

  if (Number.isNaN(endDate.getTime()) || endDate < startDate) {
    return 0;
  }

  const jsWeekDays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
  ];
  const normalizedSubject = subjectName.trim().toLowerCase();
  const matchingEntries = entries.filter((entry) => {
    if (!normalizedSubject) return true;
    return String(entry.subjectName || "").trim().toLowerCase() === normalizedSubject;
  });
  let expectedClasses = 0;

  for (
    const date = new Date(startDate);
    date <= endDate;
    date.setDate(date.getDate() + 1)
  ) {
    const day = jsWeekDays[date.getDay()];
    expectedClasses += matchingEntries.filter((entry) => entry.day === day).length;
  }

  return expectedClasses;
}

function getWeekdayName(dateInput) {
  return new Date(`${dateInput}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "long"
  });
}

function formatReadableDate(dateInput) {
  return new Date(`${dateInput}T00:00:00`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    weekday: "long"
  });
}

function getEntriesForDate(entries, dateInput) {
  const dayName = getWeekdayName(dateInput);

  return entries
    .filter((entry) => entry.day === dayName)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
}

function getDateStatus(entries, choices) {
  if (entries.length === 0) return "off";

  const dateChoices = entries.map((entry) => choices[entry._id] || "");
  const markedChoices = dateChoices.filter(Boolean);

  if (markedChoices.length === 0) return "notMarked";
  if (markedChoices.length !== entries.length) return "mixed";
  if (markedChoices.every((choice) => choice === "attended")) return "attended";
  if (markedChoices.every((choice) => choice === "missed")) return "missed";
  if (markedChoices.every((choice) => choice === "cancelled")) return "off";

  return "mixed";
}

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("attendSmartUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [timetableForm, setTimetableForm] = useState(emptyTimetableForm);
  const [editingTimetableId, setEditingTimetableId] = useState(null);
  const [timetableMessage, setTimetableMessage] = useState("");
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [apiMode, setApiMode] = useState("connected");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [activeView, setActiveView] = useState("dashboard");
  const [dailyClassChoices, setDailyClassChoices] = useState({});
  const currentUserId = String(user?.userId || "").trim();

  function handleLogin(loggedInUser) {
    localStorage.setItem("attendSmartUser", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  }

  function handleLogout() {
    localStorage.removeItem("attendSmartUser");
    setUser(null);
    setSubjects([]);
    setForm(emptyForm);
    setEditingId(null);
    setTimetableEntries([]);
    setTimetableForm(emptyTimetableForm);
    setEditingTimetableId(null);
    setDailyClassChoices({});
    setMessage("");
    setTimetableMessage("");
    setActiveView("dashboard");
  }

  const decoratedSubjects = useMemo(
    () => subjects.map(decorateSubject),
    [subjects]
  );

  const sortedSubjects = useMemo(
    () =>
      [...decoratedSubjects].sort((a, b) => {
        const rank = { Shortage: 0, Warning: 1, Safe: 2 };
        return (
          rank[a.status] - rank[b.status] ||
          a.attendancePercentage - b.attendancePercentage
        );
      }),
    [decoratedSubjects]
  );

  const totals = useMemo(() => {
    const totalClasses = decoratedSubjects.reduce(
      (sum, subject) => sum + Number(subject.totalClasses || 0),
      0
    );
    const attendedClasses = decoratedSubjects.reduce(
      (sum, subject) => sum + Number(subject.attendedClasses || 0),
      0
    );
    const overallPercentage =
      totalClasses === 0 ? 0 : (attendedClasses / totalClasses) * 100;
    const safe = decoratedSubjects.filter((subject) => subject.status === "Safe").length;
    const warning = decoratedSubjects.filter(
      (subject) => subject.status === "Warning"
    ).length;
    const shortage = decoratedSubjects.filter(
      (subject) => subject.status === "Shortage"
    ).length;
    const averageRequired =
      decoratedSubjects.length === 0
        ? 75
        : decoratedSubjects.reduce(
            (sum, subject) => sum + Number(subject.requiredPercentage || 75),
            0
          ) / decoratedSubjects.length;

    return {
      totalClasses,
      attendedClasses,
      overallPercentage: Number(overallPercentage.toFixed(2)),
      safe,
      warning,
      shortage,
      averageRequired: Number(averageRequired.toFixed(1))
    };
  }, [decoratedSubjects]);

  const prioritySubject = sortedSubjects.find(
    (subject) => subject.status !== "Safe"
  );
  const isFirstTimeSetup =
    !!currentUserId &&
    !loading &&
    !timetableLoading &&
    subjects.length === 0 &&
    timetableEntries.length === 0;
  const visibleSubjects = useMemo(
    () =>
      sortedSubjects.filter((subject) => {
        const matchesSearch = subject.name
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase());
        const matchesStatus =
          statusFilter === "All" || subject.status === statusFilter;

        return matchesSearch && matchesStatus;
      }),
    [searchTerm, sortedSubjects, statusFilter]
  );

  useEffect(() => {
    if (!currentUserId) {
      setDailyClassChoices({});
      return;
    }

    setDailyClassChoices(readScopedJson(currentUserId, "dailyChoices", {}));
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) {
      setSubjects([]);
      setLoading(false);
      return;
    }

    let isActive = true;
    setLoading(true);

    async function loadSubjects() {
      try {
        const data = await subjectApi.list();
        if (!isActive) return;
        setSubjects(data);
        setApiMode("connected");
        setMessage("");
      } catch (error) {
        if (!isActive) return;
        setApiMode("offline");
        const savedSubjects = readScopedJson(currentUserId, "subjects", null);

        if (savedSubjects) {
          setSubjects(savedSubjects);
          setMessage("Working offline. Changes are stored only in this browser for this account.");
        } else if (currentUserId === "student") {
          setSubjects(fallbackSubjects);
          setMessage("Showing sample data for the demo account. Start the server to save changes.");
        } else {
          setSubjects([]);
          setMessage("This new account starts empty. Connect the server to sync data.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadSubjects();
    return () => {
      isActive = false;
    };
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) {
      setTimetableEntries([]);
      setTimetableLoading(false);
      return;
    }

    let isActive = true;
    setTimetableLoading(true);

    async function loadTimetable() {
      try {
        const data = await timetableApi.list();
        if (!isActive) return;
        setTimetableEntries(data);
      } catch (error) {
        if (!isActive) return;
        setTimetableEntries(readScopedJson(currentUserId, "timetable", []));
      } finally {
        if (isActive) {
          setTimetableLoading(false);
        }
      }
    }

    loadTimetable();
    return () => {
      isActive = false;
    };
  }, [currentUserId]);

  useEffect(() => {
    if (currentUserId && apiMode === "offline") {
      writeScopedJson(currentUserId, "subjects", subjects);
    }
  }, [apiMode, currentUserId, subjects]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "name" ? value : value === "" ? "" : Number(value)
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!form.name.trim()) {
      setMessage("Please enter a subject name.");
      return;
    }

    if (Number(form.attendedClasses) > Number(form.totalClasses)) {
      setMessage("Attended classes cannot be more than total classes.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      totalClasses: Number(form.totalClasses),
      attendedClasses: Number(form.attendedClasses),
      requiredPercentage: Number(form.requiredPercentage || 75)
    };

    setSaving(true);

    try {
      if (apiMode === "offline") {
        const localSubject = {
          ...payload,
          _id: editingId || `local-${crypto.randomUUID()}`
        };
        setSubjects((current) =>
          editingId
            ? current.map((subject) =>
                subject._id === editingId ? localSubject : subject
              )
            : [localSubject, ...current]
        );
      } else if (editingId) {
        const updated = await subjectApi.update(editingId, payload);
        setSubjects((current) =>
          current.map((subject) => (subject._id === editingId ? updated : subject))
        );
      } else {
        const created = await subjectApi.create(payload);
        setSubjects((current) => [created, ...current]);
      }

      resetForm();
      setActiveView("subjects");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(subject) {
    setEditingId(subject._id);
    setForm({
      name: subject.name,
      totalClasses: subject.totalClasses,
      attendedClasses: subject.attendedClasses,
      requiredPercentage: subject.requiredPercentage
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteSubject(subjectId) {
    setMessage("");

    try {
      if (apiMode !== "offline") {
        await subjectApi.remove(subjectId);
      }

      setSubjects((current) =>
        current.filter((subject) => subject._id !== subjectId)
      );

      if (editingId === subjectId) {
        resetForm();
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function recordClass(subject, attended) {
    setMessage("");

    const payload = {
      name: subject.name,
      totalClasses: Number(subject.totalClasses) + 1,
      attendedClasses: Number(subject.attendedClasses) + (attended ? 1 : 0),
      requiredPercentage: Number(subject.requiredPercentage || 75)
    };

    try {
      if (apiMode === "offline") {
        setSubjects((current) =>
          current.map((item) =>
            item._id === subject._id ? { ...item, ...payload } : item
          )
        );
        return;
      }

      const updated = await subjectApi.update(subject._id, payload);
      setSubjects((current) =>
        current.map((item) => (item._id === subject._id ? updated : item))
      );
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateSubjectAttendance(subject, totalDelta, attendedDelta) {
    const payload = {
      name: subject.name,
      totalClasses: Math.max(0, Number(subject.totalClasses || 0) + totalDelta),
      attendedClasses: Math.max(
        0,
        Number(subject.attendedClasses || 0) + attendedDelta
      ),
      requiredPercentage: Number(subject.requiredPercentage || 75)
    };

    if (payload.attendedClasses > payload.totalClasses) {
      payload.attendedClasses = payload.totalClasses;
    }

    if (apiMode === "offline") {
      setSubjects((current) =>
        current.map((item) =>
          item._id === subject._id ? { ...item, ...payload } : item
        )
      );
      return;
    }

    const updated = await subjectApi.update(subject._id, payload);
    setSubjects((current) =>
      current.map((item) => (item._id === subject._id ? updated : item))
    );
  }

  async function handleClassChoice(entry, choice, dateKey = formatDateInput(new Date())) {
    setMessage("");

    const previousChoice = dailyClassChoices[dateKey]?.[entry._id] || "";
    const nextChoice = choice === previousChoice ? "" : choice;
    const previousDelta =
      attendanceChoiceDelta[previousChoice] || attendanceChoiceDelta[""];
    const nextDelta = attendanceChoiceDelta[nextChoice] || attendanceChoiceDelta[""];
    const totalDelta = nextDelta.total - previousDelta.total;
    const attendedDelta = nextDelta.attended - previousDelta.attended;
    const subject = subjects.find(
      (item) =>
        item.name.trim().toLowerCase() ===
        String(entry.subjectName || "").trim().toLowerCase()
    );

    if (!subject && (totalDelta !== 0 || attendedDelta !== 0)) {
      setMessage(`Add ${entry.subjectName} as a subject before marking attendance.`);
      return;
    }

    try {
      if (totalDelta !== 0 || attendedDelta !== 0) {
        await updateSubjectAttendance(subject, totalDelta, attendedDelta);
      }

      setDailyClassChoices((current) => {
        const nextDateChoices = { ...(current[dateKey] || {}) };

        if (nextChoice) {
          nextDateChoices[entry._id] = nextChoice;
        } else {
          delete nextDateChoices[entry._id];
        }

        const nextChoices = {
          ...current,
          [dateKey]: nextDateChoices
        };

        if (Object.keys(nextDateChoices).length === 0) {
          delete nextChoices[dateKey];
        }

        writeScopedJson(currentUserId, "dailyChoices", nextChoices);
        return nextChoices;
      });
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleBulkClassChoice(
    entriesForDate,
    choice,
    dateKey = formatDateInput(new Date())
  ) {
    setMessage("");

    if (!entriesForDate.length) {
      return;
    }

    const nextDateChoices = { ...(dailyClassChoices[dateKey] || {}) };
    const subjectUpdates = new Map();
    const missingSubjects = new Set();

    for (const entry of entriesForDate) {
      const previousChoice = dailyClassChoices[dateKey]?.[entry._id] || "";
      const nextChoice = choice;
      const previousDelta =
        attendanceChoiceDelta[previousChoice] || attendanceChoiceDelta[""];
      const nextDelta = attendanceChoiceDelta[nextChoice] || attendanceChoiceDelta[""];
      const totalDelta = nextDelta.total - previousDelta.total;
      const attendedDelta = nextDelta.attended - previousDelta.attended;

      if (totalDelta === 0 && attendedDelta === 0) {
        if (nextChoice) {
          nextDateChoices[entry._id] = nextChoice;
        } else {
          delete nextDateChoices[entry._id];
        }
        continue;
      }

      const subject = subjects.find(
        (item) =>
          item.name.trim().toLowerCase() ===
          String(entry.subjectName || "").trim().toLowerCase()
      );

      if (!subject) {
        missingSubjects.add(entry.subjectName);
        continue;
      }

      if (nextChoice) {
        nextDateChoices[entry._id] = nextChoice;
      } else {
        delete nextDateChoices[entry._id];
      }

      const existingUpdate = subjectUpdates.get(subject._id) || {
        subject,
        totalDelta: 0,
        attendedDelta: 0
      };

      existingUpdate.totalDelta += totalDelta;
      existingUpdate.attendedDelta += attendedDelta;
      subjectUpdates.set(subject._id, existingUpdate);
    }

    try {
      if (apiMode === "offline") {
        setSubjects((current) =>
          current.map((item) => {
            const update = subjectUpdates.get(item._id);

            if (!update) return item;

            const totalClasses = Math.max(
              0,
              Number(item.totalClasses || 0) + update.totalDelta
            );
            const attendedClasses = Math.min(
              totalClasses,
              Math.max(0, Number(item.attendedClasses || 0) + update.attendedDelta)
            );

            return {
              ...item,
              totalClasses,
              attendedClasses
            };
          })
        );
      } else {
        for (const { subject, totalDelta, attendedDelta } of subjectUpdates.values()) {
          await updateSubjectAttendance(subject, totalDelta, attendedDelta);
        }
      }

      setDailyClassChoices((current) => {
        const nextChoices = {
          ...current,
          [dateKey]: nextDateChoices
        };

        if (Object.keys(nextDateChoices).length === 0) {
          delete nextChoices[dateKey];
        }

        writeScopedJson(currentUserId, "dailyChoices", nextChoices);
        return nextChoices;
      });

      if (missingSubjects.size > 0) {
        setMessage(
          `Some classes were skipped because these subjects are not in your subject list: ${Array.from(
            missingSubjects
          ).join(", ")}.`
        );
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  function updateTimetableForm(event) {
    const { name, value } = event.target;
    setTimetableForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function resetTimetableForm() {
    setTimetableForm(emptyTimetableForm);
    setEditingTimetableId(null);
  }

  async function handleTimetableSubmit(event) {
    event.preventDefault();
    setTimetableMessage("");

    if (!timetableForm.subjectName.trim()) {
      setTimetableMessage("Please enter or select a subject.");
      return;
    }

    const subjectName = timetableForm.subjectName.trim();
    const existingSubject = subjects.find(
      (subject) => subject.name.toLowerCase() === subjectName.toLowerCase()
    );

    const payload = {
      day: timetableForm.day,
      subjectName,
      order: timetableEntries.filter((entry) => entry.day === timetableForm.day).length
    };
    const existingEntry = timetableEntries.find(
      (entry) => entry._id === editingTimetableId
    );

    if (existingEntry) {
      payload.order =
        existingEntry.day === timetableForm.day
          ? Number(existingEntry.order || 0)
          : timetableEntries.filter((entry) => entry.day === timetableForm.day)
              .length;
    }

    try {
      if (!existingSubject) {
        const newSubject = {
          name: subjectName,
          totalClasses: 0,
          attendedClasses: 0,
          requiredPercentage: 75
        };

        if (apiMode === "offline") {
          setSubjects((current) => [
            {
              ...newSubject,
              _id: `local-subject-${crypto.randomUUID()}`
            },
            ...current
          ]);
        } else {
          const createdSubject = await subjectApi.create(newSubject);
          setSubjects((current) => [createdSubject, ...current]);
        }
      }

      if (apiMode === "offline") {
        const localEntry = {
          ...payload,
          _id: editingTimetableId || `local-timetable-${crypto.randomUUID()}`
        };
        setTimetableEntries((current) => {
          const next = editingTimetableId
            ? current.map((entry) =>
                entry._id === editingTimetableId ? localEntry : entry
              )
            : [...current, localEntry];
          writeScopedJson(currentUserId, "timetable", next);
          return next;
        });
      } else if (editingTimetableId) {
        const updated = await timetableApi.update(editingTimetableId, payload);
        setTimetableEntries((current) =>
          current.map((entry) =>
            entry._id === editingTimetableId ? updated : entry
          )
        );
      } else {
        const created = await timetableApi.create(payload);
        setTimetableEntries((current) => [...current, created]);
      }

      setTimetableForm({
        ...emptyTimetableForm,
        day: payload.day
      });
      setEditingTimetableId(null);
    } catch (error) {
      setTimetableMessage(error.message);
    }
  }

  function startTimetableEdit(entry) {
    setEditingTimetableId(entry._id);
    setTimetableForm({
      day: entry.day,
      subjectName: entry.subjectName
    });
    setActiveView("timetable");
  }

  async function deleteTimetableEntry(entryId) {
    setTimetableMessage("");

    try {
      if (apiMode !== "offline") {
        await timetableApi.remove(entryId);
      }

      setTimetableEntries((current) => {
        const next = current.filter((entry) => entry._id !== entryId);
        if (apiMode === "offline") {
          writeScopedJson(currentUserId, "timetable", next);
        }
        return next;
      });

      if (editingTimetableId === entryId) {
        resetTimetableForm();
      }
    } catch (error) {
      setTimetableMessage(error.message);
    }
  }

  async function reorderTimetableEntries(day, draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) return;

    const dayEntries = timetableEntries
      .filter((entry) => entry.day === day)
      .sort((a, b) => {
        const orderDiff = Number(a.order || 0) - Number(b.order || 0);
        if (orderDiff !== 0) return orderDiff;
        return String(a.subjectName || "").localeCompare(String(b.subjectName || ""));
      });
    const draggedIndex = dayEntries.findIndex((entry) => entry._id === draggedId);
    const targetIndex = dayEntries.findIndex((entry) => entry._id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const reorderedDayEntries = [...dayEntries];
    const [draggedEntry] = reorderedDayEntries.splice(draggedIndex, 1);
    reorderedDayEntries.splice(targetIndex, 0, draggedEntry);
    const orderedUpdates = reorderedDayEntries.map((entry, index) => ({
      ...entry,
      order: index
    }));

    setTimetableEntries((current) => {
      const updated = current.map((entry) => {
        const orderedEntry = orderedUpdates.find((item) => item._id === entry._id);
        return orderedEntry || entry;
      });

      if (apiMode === "offline") {
        writeScopedJson(currentUserId, "timetable", updated);
      }

      return updated;
    });

    if (apiMode !== "offline") {
      try {
        await Promise.all(
          orderedUpdates.map((entry) =>
            timetableApi.update(entry._id, {
              day: entry.day,
              subjectName: entry.subjectName,
              order: entry.order
            })
          )
        );
      } catch (error) {
        setTimetableMessage(error.message);
      }
    }
  }

  async function moveTimetableEntry(day, draggedId, targetIndex) {
    if (!draggedId) return;

    const draggedEntry = timetableEntries.find((entry) => entry._id === draggedId);
    if (!draggedEntry) return;

    const affectedDays = new Set([draggedEntry.day, day]);
    const nextEntries = timetableEntries.map((entry) =>
      entry._id === draggedId ? { ...entry, day } : entry
    );
    const targetDayEntries = nextEntries
      .filter((entry) => entry.day === day && entry._id !== draggedId)
      .sort((a, b) => {
        const orderDiff = Number(a.order || 0) - Number(b.order || 0);
        if (orderDiff !== 0) return orderDiff;
        return String(a.subjectName || "").localeCompare(String(b.subjectName || ""));
      });
    const insertionIndex = Math.max(
      0,
      Math.min(Number(targetIndex || 0), targetDayEntries.length)
    );

    targetDayEntries.splice(insertionIndex, 0, {
      ...draggedEntry,
      day
    });

    const updatedById = new Map();
    targetDayEntries.forEach((entry, index) => {
      updatedById.set(entry._id, { ...entry, day, order: index });
    });

    if (draggedEntry.day !== day) {
      nextEntries
        .filter((entry) => entry.day === draggedEntry.day && entry._id !== draggedId)
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
        .forEach((entry, index) => {
          updatedById.set(entry._id, { ...entry, order: index });
        });
    }

    const updatedEntries = nextEntries.map((entry) => updatedById.get(entry._id) || entry);

    setTimetableEntries(updatedEntries);

    if (apiMode === "offline") {
      writeScopedJson(currentUserId, "timetable", updatedEntries);
      return;
    }

    try {
      await Promise.all(
        updatedEntries
          .filter((entry) => affectedDays.has(entry.day) || updatedById.has(entry._id))
          .map((entry) =>
            timetableApi.update(entry._id, {
              day: entry.day,
              subjectName: entry.subjectName,
              order: entry.order || 0
            })
          )
      );
    } catch (error) {
      setTimetableMessage(error.message);
    }
  }

  async function handleAiSetupImport(payload) {
    setMessage("");

    if (apiMode === "offline") {
      throw new Error("AI setup import needs the backend server and Gemini API configuration.");
    }

    const response = await importApi.setup({
      ...payload,
      replaceExisting: true
    });

    setSubjects(response.subjects || []);
    setTimetableEntries(response.timetableEntries || []);
    setDailyClassChoices({});
    writeScopedJson(currentUserId, "dailyChoices", {});
    setActiveView("dashboard");
    setMessage(
      response.warnings?.length
        ? response.warnings.join(" ")
        : response.summary || "AI setup imported successfully."
    );

    return response;
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <AppShell
      activeView={activeView}
      apiMode={apiMode}
      onLogout={handleLogout}
      onViewChange={setActiveView}
      user={user}
    >
      {activeView === "dashboard" && (
        <DashboardView
          apiMode={apiMode}
          isFirstTimeSetup={isFirstTimeSetup}
          onOpenTimetable={() => setActiveView("timetable")}
          onSetupImport={handleAiSetupImport}
          prioritySubject={prioritySubject}
          subjectCount={decoratedSubjects.length}
          subjects={decoratedSubjects}
          dailyClassChoices={dailyClassChoices}
          onClassChoice={handleClassChoice}
          onBulkClassChoice={handleBulkClassChoice}
          timetableEntries={timetableEntries}
          totals={totals}
          user={user}
        />
      )}

      {activeView === "subjects" && (
        <SubjectsView
          editingId={editingId}
          form={form}
          loading={loading}
          message={message}
          onChange={updateForm}
          onClearFilters={() => {
            setSearchTerm("");
            setStatusFilter("All");
          }}
          onDelete={deleteSubject}
          onEdit={startEdit}
          onReset={resetForm}
          onSearchChange={setSearchTerm}
          onStatusChange={setStatusFilter}
          onSubmit={handleSubmit}
          saving={saving}
          searchTerm={searchTerm}
          sortedSubjects={sortedSubjects}
          statusFilter={statusFilter}
          totals={totals}
          visibleSubjects={visibleSubjects}
        />
      )}

      {activeView === "timetable" && (
        <TimetableView
          editingId={editingTimetableId}
          entries={timetableEntries}
          form={timetableForm}
          loading={timetableLoading}
          message={timetableMessage}
          onChange={updateTimetableForm}
          onDelete={deleteTimetableEntry}
          onEdit={startTimetableEdit}
          onMoveEntry={moveTimetableEntry}
          onReorder={reorderTimetableEntries}
          onReset={resetTimetableForm}
          onSubmit={handleTimetableSubmit}
          subjects={decoratedSubjects}
        />
      )}

      {activeView === "planner" && (
        <DatePlannerView
          subjects={decoratedSubjects}
          timetableEntries={timetableEntries}
        />
      )}

      {activeView === "calendar" && (
        <CalendarView
          choices={dailyClassChoices}
          entries={timetableEntries}
          onBulkSelectChoice={handleBulkClassChoice}
          onOpenTimetable={() => setActiveView("timetable")}
          onSelectChoice={handleClassChoice}
          totals={totals}
        />
      )}

      {activeView === "analytics" && (
        <AnalyticsView
          prioritySubject={prioritySubject}
          subjects={decoratedSubjects}
          totals={totals}
        />
      )}

      {activeView === "account" && (
        <AccountView
          apiMode={apiMode}
          onLogout={handleLogout}
          subjectCount={decoratedSubjects.length}
          totals={totals}
          user={user}
        />
      )}

      {activeView === "help" && <HelpView />}
    </AppShell>
  );
}

function AppShell({
  activeView,
  apiMode,
  children,
  onLogout,
  onViewChange,
  user
}) {
  const activeItem = menuItems.find((item) => item.id === activeView);
  const showPageHeader = activeView !== "subjects";

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f7f4ee] text-stone-950">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col lg:flex-row">
        <aside className="border-b border-stone-200 bg-white px-3 py-3 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-4 lg:py-5">
          <div className="flex items-center justify-between gap-3 lg:block">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-stone-950 text-teal-200">
                <GraduationCap size={22} />
              </span>
              <div>
                <p className="text-sm font-extrabold text-stone-950">AttendSmart</p>
                <p className="text-xs font-medium text-stone-500">
                  {user.userId}
                </p>
              </div>
            </div>
            <ConnectionPill apiMode={apiMode} />
          </div>

          <nav className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeView;

              return (
                <button
                  className={`inline-flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition lg:w-full ${
                    active
                      ? "bg-stone-950 text-white shadow-sm"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                  }`}
                  key={item.id}
                  type="button"
                  onClick={() => onViewChange(item.id)}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            className="mt-4 hidden w-full items-center justify-center gap-2 rounded-lg border border-stone-300 px-3 py-2.5 text-sm font-bold text-stone-700 transition hover:bg-stone-50 lg:inline-flex"
            type="button"
            onClick={onLogout}
          >
            <LogOut size={16} />
            Logout
          </button>
        </aside>

        <div className="min-w-0 flex-1">
          {showPageHeader && (
            <header className="sticky top-0 z-10 border-b border-stone-200 bg-[#f7f4ee]/95 px-3 py-3 backdrop-blur sm:px-5 lg:px-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
                    {activeItem?.label || "Dashboard"}
                  </p>
                  <h1 className="text-xl font-extrabold text-stone-950 sm:text-2xl">
                    {activeItem?.label === "Dashboard"
                      ? "Attendance Dashboard"
                      : activeItem?.label}
                  </h1>
                </div>
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-700 shadow-sm transition hover:bg-stone-50 lg:hidden"
                  type="button"
                  onClick={onLogout}
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </header>
          )}

          <div className={`px-3 ${showPageHeader ? "py-4" : "pt-4 pb-4"} sm:px-5 lg:px-6`}>{children}</div>
        </div>
      </div>
    </main>
  );
}

function DashboardView({
  apiMode,
  dailyClassChoices,
  isFirstTimeSetup = false,
  onBulkClassChoice,
  onClassChoice,
  onOpenTimetable,
  onSetupImport,
  prioritySubject,
  subjectCount,
  subjects,
  timetableEntries,
  totals,
  user
}) {
  const classesNeededTotal = subjects.reduce(
    (sum, subject) => sum + (subject.classesNeeded || 0),
    0
  );
  const bunkBank = subjects.reduce(
    (sum, subject) => sum + Number(subject.classesCanBunk || 0),
    0
  );
  const riskLevel =
    totals.shortage > 0
      ? "High"
      : totals.warning > 0
        ? "Medium"
        : "Low";

  return (
    <div className="flex min-h-0 flex-col gap-2.5 lg:h-[calc(100vh-8.75rem)] lg:overflow-hidden">
      {isFirstTimeSetup && (
        <FirstTimeSetupCard apiMode={apiMode} onImport={onSetupImport} user={user} />
      )}

      <section className="grid min-h-0 gap-2.5 xl:flex-1 xl:grid-cols-[minmax(0,1.18fr)_minmax(320px,360px)] xl:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-2.5">
          <DashboardHeader
            apiMode={apiMode}
            compact
            prioritySubject={prioritySubject}
            riskLevel={riskLevel}
            subjectCount={subjectCount}
            totals={totals}
            user={user}
          />

          <section className="grid flex-shrink-0 gap-2 md:grid-cols-2 xl:grid-cols-4">
            <InsightCard
              compact
              icon={ShieldCheck}
              label="Risk level"
              value={riskLevel}
              detail={`${totals.shortage} shortage`}
            />
            <InsightCard
              compact
              icon={Clock3}
              label="Classes needed"
              value={classesNeededTotal}
              detail="to recover"
            />
            <InsightCard
              compact
              icon={UserMinus}
              label="Bunk allowance"
              value={bunkBank}
              detail="safe buffer"
            />
            <InsightCard
              compact
              icon={CheckCircle2}
              label="Attendance needed"
              value={prioritySubject ? prioritySubject.name : "All clear"}
              detail={
                prioritySubject
                  ? `${prioritySubject.classesNeeded ?? 0} classes to recover`
                  : "all subjects are safe"
              }
            />
          </section>
        </div>

        <TodayClassTracker
          choices={dailyClassChoices}
          compact
          entries={timetableEntries}
          onBulkSelectChoice={onBulkClassChoice}
          onOpenTimetable={onOpenTimetable}
          onSelectChoice={onClassChoice}
          title="Today's classes"
        />
      </section>
    </div>
  );
}

function DashboardHeader({
  apiMode,
  compact = false,
  prioritySubject,
  riskLevel,
  subjectCount,
  totals,
  user
}) {
  const safeOverall = totals.overallPercentage >= totals.averageRequired;
  const riskBadge =
    riskLevel === "High"
      ? "bg-rose-50 text-rose-700 ring-rose-100"
      : riskLevel === "Medium"
        ? "bg-amber-50 text-amber-700 ring-amber-100"
        : "bg-emerald-50 text-emerald-700 ring-emerald-100";

  return (
    <section className={`rounded-lg border border-stone-200 bg-white shadow-sm ${compact ? "p-3" : "p-5 sm:p-6"}`}>
      <div className={`flex flex-col ${compact ? "gap-2.5 lg:flex-row lg:items-center lg:justify-between" : "gap-5 lg:flex-row lg:items-center lg:justify-between"}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ConnectionPill apiMode={apiMode} />
            <span className={`rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${riskBadge}`}>
              {riskLevel} risk
            </span>
          </div>
          <h2 className={`${compact ? "mt-1.5 text-lg sm:text-xl" : "mt-4 text-2xl sm:text-3xl"} font-extrabold text-stone-950`}>
            Welcome back, {user.userId}
          </h2>
          <p className={`${compact ? "mt-1 text-[11px] leading-4 sm:text-xs" : "mt-2 text-sm leading-6"} max-w-2xl text-stone-500`}>
            {prioritySubject
              ? `${prioritySubject.name} is the first subject to recover.`
              : "Your attendance is currently on track across tracked subjects."}
          </p>
        </div>

        <div className={`grid ${compact ? "gap-1.5 sm:grid-cols-3 lg:w-[390px]" : "gap-3 sm:grid-cols-3 lg:w-[520px]"}`}>
          <MiniMetric
            compact={compact}
            icon={CircleGauge}
            label="Overall"
            value={formatPercent(totals.overallPercentage)}
          />
          <MiniMetric
            compact={compact}
            icon={ShieldCheck}
            label="Safe subjects"
            value={`${totals.safe}/${subjectCount}`}
          />
          <MiniMetric
            compact={compact}
            icon={BookOpen}
            label="Needs attendance"
            value={prioritySubject ? prioritySubject.name : "All clear"}
          />
        </div>
      </div>

      <div className={`${compact ? "mt-2.5 p-2.5" : "mt-5 p-4"} rounded-lg bg-[#f7f4ee]`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`${compact ? "text-[11px] sm:text-xs" : "text-sm"} font-bold text-stone-800`}>
              {safeOverall ? "Eligibility looks stable" : "Eligibility needs attention"}
            </p>
            <p className="text-xs font-medium text-stone-500">
              Minimum average target is {formatPercent(totals.averageRequired)}
            </p>
          </div>
          <p className={`${compact ? "text-base" : "text-xl"} font-extrabold text-stone-950`}>
            {totals.attendedClasses}/{totals.totalClasses}
          </p>
        </div>
        <div className={`${compact ? "mt-2 h-1.5" : "mt-3 h-3"} overflow-hidden rounded-full bg-white`}>
          <div
            className={`h-full rounded-full ${
              safeOverall ? "bg-emerald-500" : "bg-amber-500"
            }`}
            style={{ width: `${Math.min(totals.overallPercentage, 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
}

function DashboardWatchlist({ subjects }) {
  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white p-2.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Watchlist
          </p>
          <h2 className="text-xs font-bold text-stone-950">Lowest attendance</h2>
        </div>
        <AlertTriangle className="text-amber-600" size={16} />
      </div>

      <div className="mt-2.5 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1">
        {subjects.map((subject) => (
          <div className="rounded-lg bg-[#f7f4ee] px-2.5 py-1.5" key={subject._id}>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-xs font-bold text-stone-950">
                {subject.name}
              </p>
              <span className={`text-[11px] font-bold ${statusStyles[subject.status].text}`}>
                {formatPercent(subject.attendancePercentage)}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-stone-500">
              Need {subject.classesNeeded ?? 0} more classes
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function SubjectsView({
  editingId,
  form,
  loading,
  message,
  onChange,
  onClearFilters,
  onDelete,
  onEdit,
  onReset,
  onSearchChange,
  onStatusChange,
  onSubmit,
  saving,
  searchTerm,
  sortedSubjects,
  statusFilter,
  totals,
  visibleSubjects
}) {
  return (
    <section className="grid w-full gap-3 xl:grid-cols-[270px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
      <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <SubjectForm
          form={form}
          editingId={editingId}
          saving={saving}
          message={message}
          onChange={onChange}
          onReset={onReset}
          onSubmit={onSubmit}
        />
        <FocusPanel
          prioritySubject={sortedSubjects.find((subject) => subject.status !== "Safe")}
          totals={totals}
        />
      </div>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Subject plan
            </p>
            <h2 className="text-xl font-bold text-stone-950 sm:text-2xl">
              Priority sorted subjects
            </h2>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-600 shadow-sm">
            <Layers3 size={16} />
            {visibleSubjects.length}/{sortedSubjects.length} visible
          </div>
        </div>

        <SubjectToolbar
          searchTerm={searchTerm}
          statusFilter={statusFilter}
          onSearchChange={onSearchChange}
          onStatusChange={onStatusChange}
          totals={totals}
        />

        <SubjectGrid
          loading={loading}
          onClearFilters={onClearFilters}
          onDelete={onDelete}
          onEdit={onEdit}
          sortedSubjects={sortedSubjects}
          visibleSubjects={visibleSubjects}
        />
      </div>
    </section>
  );
}

function TimetableView({
  editingId,
  entries,
  form,
  loading,
  message,
  onChange,
  onDelete,
  onEdit,
  onMoveEntry,
  onReorder,
  onReset,
  onSubmit,
  subjects
}) {
  const sortedEntries = [...entries].sort((a, b) => {
    const dayDiff = weekDays.indexOf(a.day) - weekDays.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    const orderDiff = Number(a.order || 0) - Number(b.order || 0);
    if (orderDiff !== 0) return orderDiff;
    return String(a.subjectName || "").localeCompare(String(b.subjectName || ""));
  });
  const [draggingEntryId, setDraggingEntryId] = useState(null);
  const totalClasses = sortedEntries.length;
  const entriesByDay = weekDays.reduce((acc, day) => {
    acc[day] = sortedEntries.filter((entry) => entry.day === day);
    return acc;
  }, {});
  const visibleSlots = Array.from({
    length: Math.max(
      timetableSlots.length,
      1,
      ...weekDays.map((day) => entriesByDay[day].length)
    )
  }).map((_, index) => timetableSlots[index] || `Period ${index + 1}`);
  const gridTemplateColumns = `150px repeat(${visibleSlots.length}, minmax(140px, 1fr))`;
  const minTableWidth = 150 + visibleSlots.length * 140;
  const busiestDay = weekDays
    .map((day) => ({
      day,
      count: sortedEntries.filter((entry) => entry.day === day).length
    }))
    .sort((a, b) => b.count - a.count)[0];

  return (
    <section className="space-y-5 pb-36">
      <div className="min-w-0 space-y-5">
        <section className="grid gap-4 md:grid-cols-3">
          <InsightCard
            icon={CalendarCheck2}
            label="Weekly classes"
            value={totalClasses}
            detail="entries in timetable"
          />
          <InsightCard
            icon={Clock3}
            label="Busiest day"
            value={busiestDay?.day || "None"}
            detail={`${busiestDay?.count || 0} classes`}
          />
          <InsightCard
            icon={BookOpen}
            label="Subjects used"
            value={new Set(entries.map((entry) => entry.subjectName)).size}
            detail="unique subject names"
          />
        </section>

        <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">
                Weekly timetable
              </p>
              <h2 className="text-2xl font-bold text-stone-950">
                Weekday course grid
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                Weekdays are rows. Periods are columns. Drag subjects between cells to rearrange.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-sm font-bold text-teal-700 ring-1 ring-teal-100">
              <CalendarDays size={16} />
              Monday to Sunday
            </span>
          </div>

          {loading ? (
            <div className="mt-5 rounded-lg bg-[#f7f4ee] p-4 text-sm font-medium text-stone-500">
              Loading timetable...
            </div>
          ) : entries.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-stone-300 bg-[#f7f4ee] p-8 text-center">
              <CalendarCheck2 className="mx-auto text-teal-700" size={32} />
              <h3 className="mt-3 text-lg font-bold text-stone-950">
                No classes added yet
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                Add subjects to days, like DSA on Monday or DBMS on Wednesday.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <div
                className="rounded-lg border border-stone-200 bg-white"
                style={{ minWidth: `${minTableWidth}px` }}
              >
                <div
                  className="grid border-b border-stone-200 bg-emerald-200/80"
                  style={{ gridTemplateColumns }}
                >
                  <div className="px-4 py-3 text-sm font-extrabold uppercase text-stone-950">
                    Weekday
                  </div>
                  {visibleSlots.map((slot) => (
                    <div
                      className="border-l border-stone-300 px-3 py-3 text-center text-sm font-extrabold text-stone-950"
                      key={slot}
                    >
                      {slot}
                    </div>
                  ))}
                </div>

                {weekDays.map((day, dayIndex) => (
                  <div
                    className={`grid min-h-20 border-b border-stone-200 last:border-b-0 ${
                      dayIndex % 2 === 1 ? "bg-emerald-50" : "bg-white"
                    }`}
                    key={day}
                    style={{ gridTemplateColumns }}
                  >
                    <div className="flex items-center px-4 py-3 text-sm font-extrabold text-stone-700">
                      {day}
                    </div>
                    {visibleSlots.map((slot, slotIndex) => {
                      const entry = entriesByDay[day][slotIndex];

                      return (
                        <div
                          className="border-l border-stone-200 p-2"
                          key={`${day}-${slot}`}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.preventDefault();
                            onMoveEntry(day, draggingEntryId, slotIndex);
                            setDraggingEntryId(null);
                          }}
                        >
                          {entry ? (
                            <TimetableEntryCard
                              entry={entry}
                              onDelete={onDelete}
                              onEdit={onEdit}
                              onDragEnd={() => setDraggingEntryId(null)}
                              onDragStart={() => setDraggingEntryId(entry._id)}
                              onDrop={() => {
                                onReorder(day, draggingEntryId, entry._id);
                                setDraggingEntryId(null);
                              }}
                            />
                          ) : (
                            <div className="grid h-full min-h-20 place-items-center rounded-lg border border-dashed border-stone-300 bg-white/50 text-xs font-medium text-stone-400">
                              Empty
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="group fixed bottom-0 left-0 right-0 z-30 px-3 pb-3 lg:left-72">
        <div className="mx-auto max-w-5xl rounded-t-lg border border-stone-200 bg-white shadow-soft transition-transform duration-300 translate-y-[calc(100%-58px)] group-hover:translate-y-0 focus-within:translate-y-0">
          <div className="flex items-center justify-center border-b border-stone-100 px-4 py-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-stone-950 px-4 py-2 text-sm font-bold text-white">
              <Plus size={16} />
              {editingId ? "Edit class" : "Add class"}
            </span>
          </div>

          <form className="p-4" onSubmit={onSubmit}>
            <div className="grid gap-3 md:grid-cols-[180px_minmax(0,1fr)_auto] md:items-end">
              <label className="block">
                <span className="text-sm font-semibold text-stone-700">Day</span>
                <select
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
                  name="day"
                  value={form.day}
                  onChange={onChange}
                >
                  {weekDays.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-stone-700">
                  Subject
                </span>
                <input
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
                  list="timetable-subjects"
                  name="subjectName"
                  placeholder="Example: DSA"
                  value={form.subjectName}
                  onChange={onChange}
                  required
                />
                <datalist id="timetable-subjects">
                  {subjects.map((subject) => (
                    <option key={subject._id} value={subject.name} />
                  ))}
                </datalist>
              </label>

              <div className="flex gap-2">
                <button
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-stone-800 md:flex-none"
                  type="submit"
                >
                  <Plus size={18} />
                  {editingId ? "Update" : "Add"}
                </button>
                {editingId && (
                  <button
                    className="rounded-lg border border-stone-300 px-4 py-3 text-sm font-bold text-stone-700 transition hover:bg-stone-50"
                    type="button"
                    onClick={onReset}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {message && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 ring-1 ring-amber-100">
                {message}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

function TimetableEntryCard({
  entry,
  onDragEnd,
  onDragStart,
  onDrop
}) {
  return (
    <div
      className="grid min-h-16 cursor-grab place-items-center rounded-lg border border-stone-200 bg-white px-3 py-2 text-center shadow-sm transition hover:border-teal-200 hover:shadow-md active:cursor-grabbing"
      draggable
      onDragEnd={onDragEnd}
      onDragOver={(event) => event.preventDefault()}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
    >
      <p className="w-full truncate font-bold text-stone-950">
        {entry.subjectName}
      </p>
    </div>
  );
}

function DatePlannerView({ compact = false, subjects, timetableEntries = [] }) {
  const overallPlannerId = "__overall__";
  const today = new Date();
  const defaultDate = new Date(today);
  defaultDate.setDate(today.getDate() + 30);

  const [selectedSubjectId, setSelectedSubjectId] = useState(
    overallPlannerId
  );
  const [targetDate, setTargetDate] = useState(
    formatDateInput(defaultDate)
  );
  const [extraClasses, setExtraClasses] = useState(0);
  const [plannedAttendanceMode, setPlannedAttendanceMode] = useState("all");
  const [manualAttendCount, setManualAttendCount] = useState("");

  const overallSubject = useMemo(() => {
    const totalClasses = subjects.reduce(
      (sum, subject) => sum + Number(subject.totalClasses || 0),
      0
    );
    const attendedClasses = subjects.reduce(
      (sum, subject) => sum + Number(subject.attendedClasses || 0),
      0
    );
    const requiredPercentage =
      subjects.length === 0
        ? 75
        : subjects.reduce(
            (sum, subject) => sum + Number(subject.requiredPercentage || 75),
            0
          ) / subjects.length;
    const attendancePercentage =
      totalClasses === 0 ? 0 : (attendedClasses / totalClasses) * 100;

    return {
      _id: overallPlannerId,
      name: "Overall Attendance",
      totalClasses,
      attendedClasses,
      requiredPercentage: Number(requiredPercentage.toFixed(2)),
      attendancePercentage: Number(attendancePercentage.toFixed(2))
    };
  }, [subjects]);

  const selectedSubject =
    selectedSubjectId === overallPlannerId
      ? overallSubject
      : subjects.find((subject) => subject._id === selectedSubjectId) ||
        overallSubject;
  const isOverallPlanner = selectedSubject._id === overallPlannerId;
  const planner = useMemo(() => {
    if (!selectedSubject) {
      return null;
    }

    const endDate = new Date(`${targetDate}T23:59:59`);
    const msPerDay = 24 * 60 * 60 * 1000;
    const daysUntil = Math.max(
      0,
      Math.ceil((endDate.getTime() - today.getTime()) / msPerDay)
    );
    const plannerSubjectName = isOverallPlanner ? "" : selectedSubject.name;
    const timetableClasses = countScheduledClassesUntil(
      timetableEntries,
      targetDate,
      plannerSubjectName
    );
    const extraClassCount = Math.max(0, Number(extraClasses || 0));
    const expectedClasses = Math.max(
      0,
      timetableClasses + extraClassCount
    );
    const timetableClassesPerWeek = timetableEntries.filter((entry) => {
      if (isOverallPlanner) return true;
      return (
        String(entry.subjectName || "").trim().toLowerCase() ===
        String(selectedSubject.name || "").trim().toLowerCase()
      );
    }).length;
    const manualCount =
      manualAttendCount === "" ? expectedClasses : Number(manualAttendCount);
    const plannedAttended =
      plannedAttendanceMode === "all"
        ? expectedClasses
        : Math.max(0, Math.min(manualCount || 0, expectedClasses));
    const projectedTotal = Number(selectedSubject.totalClasses || 0) + expectedClasses;
    const projectedAttended =
      Number(selectedSubject.attendedClasses || 0) + plannedAttended;
    const projectedPercentage =
      projectedTotal === 0 ? 0 : (projectedAttended / projectedTotal) * 100;
    const projectedStatus = statusFor(projectedPercentage, selectedSubject.requiredPercentage);
    const requiredRatio = Number(selectedSubject.requiredPercentage || 75) / 100;
    const minimumAttendByDate = Math.max(
      0,
      Math.ceil(
        requiredRatio * projectedTotal - Number(selectedSubject.attendedClasses || 0)
      )
    );
    const canReachTarget =
      expectedClasses > 0
        ? minimumAttendByDate <= expectedClasses
        : selectedSubject.attendancePercentage >= selectedSubject.requiredPercentage;

    return {
      canReachTarget,
      daysUntil,
      extraClassCount,
      expectedClasses,
      minimumAttendByDate,
      plannedAttended,
      projectedAttended,
      projectedPercentage: Number(projectedPercentage.toFixed(2)),
      projectedStatus,
      projectedTotal,
      timetableClasses,
      timetableClassesPerWeek
    };
  }, [
    extraClasses,
    isOverallPlanner,
    manualAttendCount,
    plannedAttendanceMode,
    selectedSubject,
    targetDate,
    timetableEntries,
    today
  ]);

  if (subjects.length === 0 || !selectedSubject || !planner) {
    return (
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-stone-950">Date Planner</h2>
        <p className="mt-2 text-sm text-stone-500">
          Add a subject first to calculate attendance till a date.
        </p>
      </section>
    );
  }

  const StatusIcon = statusStyles[planner.projectedStatus].icon;

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">
            Date Planner
          </p>
          <h2 className="text-xl font-bold text-stone-950">
            Calculate attendance till a date
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Pick overall attendance or a subject. Expected classes are counted from your weekly timetable.
          </p>
        </div>
        <span
          className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${statusStyles[planner.projectedStatus].badge}`}
        >
          <StatusIcon size={16} />
          {planner.projectedStatus}
        </span>
      </div>

      <div
        className={`mt-5 grid gap-4 ${
          compact ? "" : "lg:grid-cols-[360px_minmax(0,1fr)]"
        }`}
      >
        <div className="space-y-4 rounded-lg bg-[#f7f4ee] p-4">
          <label className="block">
            <span className="text-sm font-semibold text-stone-700">Subject</span>
            <select
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
              value={selectedSubjectId}
              onChange={(event) => setSelectedSubjectId(event.target.value)}
            >
              <option value={overallPlannerId}>Overall Attendance</option>
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-stone-700">
              Target date
            </span>
            <input
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </label>

          <NumberInput
            label="Extra classes not in timetable"
            name="extraClasses"
            value={extraClasses}
            onChange={(event) => setExtraClasses(Number(event.target.value))}
            min={0}
          />

          <label className="block">
            <span className="text-sm font-semibold text-stone-700">
              Attendance plan
            </span>
            <select
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
              value={plannedAttendanceMode}
              onChange={(event) => setPlannedAttendanceMode(event.target.value)}
            >
              <option value="all">Attend all expected classes</option>
              <option value="manual">Enter classes I will attend</option>
            </select>
          </label>

          {plannedAttendanceMode === "manual" && (
            <NumberInput
              label="Classes you will attend"
              name="manualAttendCount"
              value={manualAttendCount}
              onChange={(event) => setManualAttendCount(event.target.value)}
              min={0}
              max={planner.expectedClasses}
            />
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <InsightCard
            icon={CalendarDays}
            label="Days left"
            value={planner.daysUntil}
            detail={`until ${targetDate}`}
          />
          <InsightCard
            icon={BookOpen}
            label="Timetable classes"
            value={planner.timetableClasses}
            detail={
              isOverallPlanner
                ? `${planner.timetableClassesPerWeek} scheduled weekly classes`
                : `${planner.timetableClassesPerWeek} weekly slots for this subject`
            }
          />
          <InsightCard
            icon={UserCheck}
            label="Planned attended"
            value={planner.plannedAttended}
            detail={`${planner.projectedAttended}/${planner.projectedTotal} projected`}
          />
          <InsightCard
            icon={CircleGauge}
            label="Expected classes"
            value={planner.expectedClasses}
            detail={`${planner.extraClassCount} extra classes added`}
          />

          <div className="rounded-lg border border-stone-200 bg-stone-950 p-4 text-white md:col-span-2">
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-200">
              Result
            </p>
            <p className="mt-2 text-lg font-bold">
              {planner.canReachTarget
                ? `Attend at least ${planner.minimumAttendByDate} of ${planner.expectedClasses} expected ${isOverallPlanner ? "total " : ""}classes to be safe by this date.`
                : `This date may be too close. Even attending all ${planner.expectedClasses} expected ${isOverallPlanner ? "total " : ""}classes may not reach the requirement.`}
            </p>
            <p className="mt-2 text-sm font-medium text-stone-300">
              Projected attendance: {formatPercent(planner.projectedPercentage)}.
              Requirement: {formatPercent(selectedSubject.requiredPercentage)}.
            </p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full ${statusStyles[planner.projectedStatus].bar}`}
                style={{
                  width: `${Math.min(planner.projectedPercentage, 100)}%`
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AnalyticsView({ prioritySubject, subjects, totals }) {
  return (
    <div className="space-y-5">
      <Analytics subjects={subjects} totals={totals} />
      <section className="grid gap-4 md:grid-cols-3">
        <InsightCard
          icon={ShieldCheck}
          label="Eligibility"
          value={`${totals.safe}/${subjects.length}`}
          detail="subjects are currently safe"
        />
        <InsightCard
          icon={AlertTriangle}
          label="Need attention"
          value={totals.warning + totals.shortage}
          detail="subjects below or near the limit"
        />
        <InsightCard
          icon={Clock3}
          label="Next priority"
          value={prioritySubject ? prioritySubject.name : "All clear"}
          detail={
            prioritySubject
              ? `${prioritySubject.classesNeeded ?? "More"} classes needed`
              : "no urgent shortage"
          }
        />
      </section>
    </div>
  );
}

function AccountView({ apiMode, onLogout, subjectCount, totals, user }) {
  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-teal-50 text-teal-700">
            <UserCheck size={24} />
          </span>
          <div>
            <h2 className="text-2xl font-extrabold text-stone-950">
              {user.userId}
            </h2>
            <p className="text-sm text-stone-500">
              {user.email || user.userId || "Demo student account"}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <MiniMetric
            icon={Layers3}
            label="Subjects"
            value={subjectCount}
          />
          <MiniMetric
            icon={CircleGauge}
            label="Overall"
            value={formatPercent(totals.overallPercentage)}
          />
          <MiniMetric
            icon={Database}
            label="Data mode"
            value={apiMode === "connected" ? "Live" : "Sample"}
          />
        </div>
      </div>

      <div className="rounded-lg border border-stone-200 bg-stone-950 p-5 text-white shadow-sm">
        <h3 className="text-lg font-bold">Session</h3>
        <p className="mt-2 text-sm leading-6 text-stone-300">
          Your login is saved in this browser. Use logout before sharing this
          laptop with someone else.
        </p>
        <button
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-bold text-stone-950 transition hover:bg-stone-100"
          type="button"
          onClick={onLogout}
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </section>
  );
}

function HelpView() {
  const tips = [
    "Use Attended or Missed after every class to keep totals accurate.",
    "Warning means you are close to the minimum requirement.",
    "Shortage means you must attend more upcoming classes to become eligible.",
    "Create account uses OTP verification. If SMTP is not configured, the dev OTP appears in the server terminal."
  ];

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-extrabold text-stone-950">
          How to use AttendSmart
        </h2>
        <div className="mt-5 space-y-3">
          {tips.map((tip, index) => (
            <div
              className="flex gap-3 rounded-lg bg-[#f7f4ee] p-4 text-sm text-stone-700"
              key={tip}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-950 text-xs font-bold text-white">
                {index + 1}
              </span>
              {tip}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-bold text-stone-950">Status meaning</h3>
        <div className="mt-4 space-y-3">
          {Object.entries(statusStyles).map(([status, style]) => {
            const Icon = style.icon;
            return (
              <div
                className={`flex items-center gap-3 rounded-lg px-3 py-2 ring-1 ${style.badge}`}
                key={status}
              >
                <Icon size={18} />
                <span className="font-bold">{status}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SubjectGrid({
  loading,
  onClearFilters,
  onDelete,
  onEdit,
  sortedSubjects,
  visibleSubjects
}) {
  if (loading) {
    return <LoadingCards />;
  }

  if (sortedSubjects.length === 0) {
    return <EmptyState />;
  }

  if (visibleSubjects.length === 0) {
    return <NoResults onClear={onClearFilters} />;
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
      {visibleSubjects.map((subject) => (
        <SubjectCard
          key={subject._id}
          subject={subject}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function DashboardActionPlan({
  bunkBank,
  classesNeededTotal,
  compact = false,
  onAddSubject,
  prioritySubject,
  riskLevel,
  totals
}) {
  const actions = prioritySubject
    ? [
        `Attend ${prioritySubject.name} first.`,
        `You need ${prioritySubject.classesNeeded ?? "more"} more attended classes in that subject.`,
        `Avoid missing classes until shortage count becomes 0.`
      ]
    : [
        "All subjects are above the current requirement.",
        `You have ${bunkBank} total missable classes available.`,
        "Keep updating attendance after every class."
      ];
  const visibleActions = compact ? actions.slice(0, 2) : actions;

  return (
      <section className={`rounded-lg border border-stone-200 bg-white shadow-sm ${compact ? "p-2.5" : "p-5"}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`${compact ? "text-xs" : "text-sm"} font-semibold uppercase tracking-wide text-stone-500`}>
            Next actions
          </p>
          <h2 className={`${compact ? "text-xs" : "text-xl"} font-bold text-stone-950`}>
            {riskLevel === "High" ? "Shortage recovery plan" : "Today's plan"}
          </h2>
        </div>
        <Sparkles className="text-teal-700" size={compact ? 16 : 22} />
      </div>

      <div className={`${compact ? "mt-2.5 space-y-1" : "mt-4 space-y-3"}`}>
        {visibleActions.map((action, index) => (
          <div className={`flex gap-1.5 rounded-lg bg-[#f7f4ee] ${compact ? "p-1.5" : "p-3"}`} key={action}>
            <span className={`grid shrink-0 place-items-center rounded-full bg-stone-950 text-xs font-bold text-white ${compact ? "h-5 w-5" : "h-7 w-7"}`}>
              {index + 1}
            </span>
            <p className={`${compact ? "text-[10px] leading-4" : "text-sm leading-6"} font-medium text-stone-700`}>
              {action}
            </p>
          </div>
        ))}
      </div>

      <div className={`${compact ? "mt-2.5 gap-1" : "mt-4 gap-3"} grid grid-cols-2`}>
        <ActionStat
          label="Total need"
          value={classesNeededTotal}
          hint="classes"
        />
        <ActionStat label="Can miss" value={bunkBank} hint="classes" />
      </div>

      {compact && onAddSubject && (
        <button
          className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-teal-700"
          type="button"
          onClick={onAddSubject}
        >
          <Plus size={12} />
          Add or update subjects
        </button>
      )}
    </section>
  );
}

function EligibilityBreakdown({ compact = false, subjects, totals }) {
  const groups = [
    {
      label: "Safe",
      value: totals.safe,
      detail: "Eligible right now",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-100"
    },
    {
      label: "Warning",
      value: totals.warning,
      detail: "Close to shortage",
      className: "bg-amber-50 text-amber-700 ring-amber-100"
    },
    {
      label: "Shortage",
      value: totals.shortage,
      detail: "Needs recovery",
      className: "bg-rose-50 text-rose-700 ring-rose-100"
    }
  ];

  return (
    <section className={`rounded-lg border border-stone-200 bg-white shadow-sm ${compact ? "p-2.5" : "p-5"}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`${compact ? "text-xs" : "text-sm"} font-semibold uppercase tracking-wide text-stone-500`}>
            Eligibility breakdown
          </p>
          <h2 className={`${compact ? "text-xs" : "text-xl"} font-bold text-stone-950`}>
            Subject status summary
          </h2>
        </div>
        <ListChecks className="text-teal-700" size={compact ? 16 : 22} />
      </div>

      <div className={`${compact ? "mt-2.5 gap-1.5" : "mt-4 gap-3"} grid md:grid-cols-3`}>
        {groups.map((group) => (
          <div
            className={`rounded-lg ring-1 ${compact ? "p-2" : "p-4"} ${group.className}`}
            key={group.label}
          >
            <p className={`${compact ? "text-lg" : "text-3xl"} font-extrabold`}>{group.value}</p>
            <p className={`${compact ? "mt-0.5 text-xs" : "mt-1 text-sm"} font-bold`}>{group.label}</p>
            <p className="text-xs font-medium opacity-80">{group.detail}</p>
          </div>
        ))}
      </div>

      <div className={`${compact ? "mt-2.5 p-2.5" : "mt-4 p-4"} rounded-lg bg-[#f7f4ee]`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`${compact ? "text-xs" : "text-sm"} font-semibold text-stone-700`}>
              Overall attendance
            </p>
            <p className="text-xs text-stone-500">
              Across {subjects.length} tracked subjects
            </p>
          </div>
          <p className={`${compact ? "text-lg" : "text-2xl"} font-extrabold text-stone-950`}>
            {formatPercent(totals.overallPercentage)}
          </p>
        </div>
        <div className={`${compact ? "mt-2 h-2" : "mt-3 h-3"} overflow-hidden rounded-full bg-white`}>
          <div
            className="h-full rounded-full bg-teal-600"
            style={{ width: `${Math.min(totals.overallPercentage, 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
}

function PolicyChecklist({ totals }) {
  const checks = [
    {
      label: "Minimum requirement",
      value: `${formatPercent(totals.averageRequired)} average target`
    },
    {
      label: "Exam safety",
      value:
        totals.shortage === 0
          ? "No shortage subjects"
          : `${totals.shortage} shortage subject${totals.shortage === 1 ? "" : "s"}`
    },
    {
      label: "Daily habit",
      value: "Update after every class"
    }
  ];

  return (
    <section className="rounded-lg border border-stone-200 bg-stone-950 p-5 text-white shadow-sm">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-white/10 p-2 text-teal-200">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h2 className="text-xl font-bold">Eligibility checklist</h2>
          <p className="text-sm text-stone-300">Important things to watch.</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {checks.map((check) => (
          <div
            className="rounded-lg border border-white/10 bg-white/5 p-3"
            key={check.label}
          >
            <p className="text-sm font-bold text-white">{check.label}</p>
            <p className="mt-1 text-sm text-stone-300">{check.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CalendarView({
  choices,
  entries,
  onBulkSelectChoice,
  onOpenTimetable,
  onSelectChoice,
  totals
}) {
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(formatDateInput(today));
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const monthLabel = visibleMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
  const statusConfig = {
    attended: { label: "Attended", dot: "bg-emerald-500", text: "text-emerald-700" },
    missed: { label: "Missed", dot: "bg-rose-500", text: "text-rose-700" },
    mixed: { label: "Mixed", dot: "bg-violet-500", text: "text-violet-700" },
    off: { label: "Off", dot: "bg-amber-500", text: "text-amber-700" },
    notMarked: { label: "Not marked", dot: "bg-stone-300", text: "text-stone-500" }
  };
  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    const days = Array.from({ length: firstDayOffset }, () => null);

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const dateKey = formatDateInput(date);
      const dateEntries = getEntriesForDate(entries, dateKey);

      days.push({
        date,
        dateKey,
        day,
        entries: dateEntries,
        status: getDateStatus(dateEntries, choices[dateKey] || {})
      });
    }

    return days;
  }, [choices, entries, visibleMonth]);
  const statusCounts = calendarDays.reduce(
    (counts, item) => {
      if (!item) return counts;
      return {
        ...counts,
        [item.status]: counts[item.status] + 1
      };
    },
    { attended: 0, missed: 0, mixed: 0, off: 0, notMarked: 0 }
  );
  const selectedEntries = getEntriesForDate(entries, selectedDate);

  function changeMonth(delta) {
    setVisibleMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + delta, 1)
    );
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-stone-200 bg-stone-950 shadow-sm">
        <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="p-5 text-white sm:p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-200">
              Calendar
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              Monthly attendance view
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-300">
              Tap a date to mark scheduled classes as attended, missed, cancelled,
              or clear the selected choice.
            </p>
          </div>
          <div className="grid gap-3 bg-white/5 p-5 sm:grid-cols-3 xl:grid-cols-1">
            <MiniMetric
              icon={CircleGauge}
              label="Overall"
              value={formatPercent(totals.overallPercentage)}
            />
            <MiniMetric
              icon={CalendarCheck2}
              label="Selected date"
              value={selectedEntries.length}
            />
            <MiniMetric
              icon={BookOpen}
              label="Weekly slots"
              value={entries.length}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">
                Month
              </p>
              <h2 className="text-2xl font-extrabold text-stone-950">
                {monthLabel}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 text-stone-700 transition hover:bg-stone-50"
                type="button"
                aria-label="Previous month"
                title="Previous month"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 text-stone-700 transition hover:bg-stone-50"
                type="button"
                aria-label="Next month"
                title="Next month"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2 text-center">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <p className="text-xs font-extrabold uppercase text-stone-500" key={day}>
                {day}
              </p>
            ))}
            {calendarDays.map((item, index) => {
              if (!item) {
                return <div className="aspect-square" key={`blank-${index}`} />;
              }

              const isSelected = item.dateKey === selectedDate;
              const isToday = item.dateKey === formatDateInput(today);
              const status = statusConfig[item.status];

              return (
                <button
                  className={`relative flex aspect-square min-h-14 flex-col items-center justify-center rounded-lg border text-sm font-bold transition ${
                    isSelected
                      ? "border-stone-950 bg-stone-950 text-white shadow-sm"
                      : "border-stone-200 bg-[#f7f4ee] text-stone-950 hover:border-teal-500 hover:bg-teal-50"
                  }`}
                  key={item.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(item.dateKey)}
                >
                  {isToday && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-teal-500" />
                  )}
                  <span>{item.day}</span>
                  <span
                    className={`mt-1 h-2 w-2 rounded-full ${status.dot} ${
                      isSelected ? "ring-2 ring-white/70" : ""
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-2 rounded-lg bg-[#f7f4ee] p-3 sm:grid-cols-5">
            {Object.entries(statusConfig).map(([key, item]) => (
              <div className="text-center" key={key}>
                <p className={`text-lg font-extrabold ${item.text}`}>
                  {statusCounts[key]}
                </p>
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  <span className="text-xs font-bold text-stone-600">
                    {item.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <TodayClassTracker
          choices={choices}
          date={selectedDate}
          entries={entries}
          onBulkSelectChoice={onBulkSelectChoice}
          onOpenTimetable={onOpenTimetable}
          onSelectChoice={onSelectChoice}
          title="Classes for selected date"
        />
      </section>
    </div>
  );
}

function TodayClassTracker({
  choices,
  compact = false,
  date = formatDateInput(new Date()),
  entries,
  onBulkSelectChoice,
  onOpenTimetable,
  onSelectChoice,
  title = "Today's classes"
}) {
  const dayName = getWeekdayName(date);
  const dateEntries = getEntriesForDate(entries, date);
  const dateChoices = choices[date] || {};
  const visibleEntries = dateEntries;

  return (
    <section className={`flex min-h-0 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm ${compact ? "p-2.5" : "p-5"}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`${compact ? "text-xs" : "text-sm"} font-semibold uppercase tracking-wide text-stone-500`}>
            {title}
          </p>
          <h2 className={`${compact ? "text-sm" : "text-xl"} font-bold text-stone-950`}>
            {formatReadableDate(date)}
          </h2>
        </div>
        <CalendarCheck2 className="text-teal-700" size={compact ? 18 : 22} />
      </div>

      <div className={`${compact ? "mt-2.5" : "mt-4"} min-h-0 flex-1 space-y-1.5 overflow-auto pr-1`}>
        {dateEntries.length === 0 ? (
          <p className={`rounded-lg bg-[#f7f4ee] ${compact ? "p-2 text-xs" : "p-3 text-sm"} text-stone-500`}>
            No classes added for {dayName}.
          </p>
        ) : (
          <>
            <div className={`rounded-lg border border-stone-200 bg-[#f7f4ee] ${compact ? "p-1.5" : "p-3"}`}>
              <p className="text-xs font-extrabold uppercase tracking-wide text-stone-500">
                Quick actions
              </p>
              <div className={`${compact ? "mt-1.5 gap-1" : "mt-3 gap-2"} flex flex-wrap`}>
                <BulkChoiceButton
                  compact={compact}
                  icon={CheckCircle2}
                  label="All present"
                  onClick={() => onBulkSelectChoice(dateEntries, "attended", date)}
                  tone="emerald"
                />
                <BulkChoiceButton
                  compact={compact}
                  icon={UserMinus}
                  label="All absent"
                  onClick={() => onBulkSelectChoice(dateEntries, "missed", date)}
                  tone="rose"
                />
                <BulkChoiceButton
                  compact={compact}
                  icon={XCircle}
                  label="All classes cancelled"
                  onClick={() => onBulkSelectChoice(dateEntries, "cancelled", date)}
                  tone="amber"
                />
                <BulkChoiceButton
                  compact={compact}
                  icon={RefreshCw}
                  label="All refresh"
                  onClick={() => onBulkSelectChoice(dateEntries, "", date)}
                  tone="stone"
                />
              </div>
            </div>

            {visibleEntries.map((entry) => (
              <div
                className={`rounded-lg bg-[#f7f4ee] ${compact ? "p-1.5" : "p-3"}`}
                key={entry._id}
              >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`truncate font-bold text-stone-950 ${compact ? "text-xs" : ""}`}>
                    {entry.subjectName}
                  </p>
                  <p className="text-xs font-medium text-stone-500">
                    {entry.day}
                  </p>
                </div>
                <div className={`flex shrink-0 items-center ${compact ? "gap-1" : "gap-1.5"}`}>
                  <TodayChoiceButton
                    compact={compact}
                    active={dateChoices[entry._id] === "attended"}
                    icon={CheckCircle2}
                    label="Attended"
                    tone="emerald"
                    onClick={() => onSelectChoice(entry, "attended", date)}
                  />
                  <TodayChoiceButton
                    compact={compact}
                    active={dateChoices[entry._id] === "missed"}
                    icon={UserMinus}
                    label="Missed"
                    tone="rose"
                    onClick={() => onSelectChoice(entry, "missed", date)}
                  />
                  <TodayChoiceButton
                    compact={compact}
                    active={dateChoices[entry._id] === "cancelled"}
                    icon={XCircle}
                    label="Class cancelled"
                    tone="amber"
                    onClick={() => onSelectChoice(entry, "cancelled", date)}
                  />
                  <TodayChoiceButton
                    compact={compact}
                    disabled={!dateChoices[entry._id]}
                    icon={RefreshCw}
                    label="Clear selected choice"
                    tone="stone"
                    onClick={() => onSelectChoice(entry, "", date)}
                  />
                </div>
              </div>
              </div>
            ))}
          </>
        )}
      </div>

      <button
        className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 text-sm font-bold text-stone-700 transition hover:bg-stone-50 ${compact ? "mt-2.5 px-2.5 py-1.5 text-[11px]" : "mt-4 px-4 py-2.5"}`}
        type="button"
        onClick={onOpenTimetable}
      >
        <CalendarDays size={compact ? 14 : 16} />
        Open weekly timetable
      </button>
    </section>
  );
}

function BulkChoiceButton({ compact = false, icon: Icon, label, onClick, tone }) {
  const tones = {
    emerald: "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50",
    rose: "border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
    amber: "border-amber-200 bg-white text-amber-700 hover:bg-amber-50",
    stone: "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
  };

  return (
    <button
      className={`inline-flex items-center rounded-lg border font-bold transition ${tones[tone]} ${compact ? "gap-1.5 px-2 py-1.5 text-[11px]" : "gap-2 px-3 py-2 text-sm"}`}
      type="button"
      onClick={onClick}
    >
      <Icon size={compact ? 14 : 16} />
      {label}
    </button>
  );
}

function TodayChoiceButton({
  active = false,
  compact = false,
  disabled = false,
  icon: Icon,
  label,
  onClick,
  tone
}) {
  const tones = {
    emerald: active
      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
      : "border-stone-200 bg-white text-stone-500 hover:border-emerald-300 hover:text-emerald-700",
    rose: active
      ? "border-rose-500 bg-rose-50 text-rose-700"
      : "border-stone-200 bg-white text-stone-500 hover:border-rose-300 hover:text-rose-700",
    amber: active
      ? "border-amber-500 bg-amber-50 text-amber-700"
      : "border-stone-200 bg-white text-stone-500 hover:border-amber-300 hover:text-amber-700",
    stone: "border-stone-200 bg-white text-stone-500 hover:border-stone-400 hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:text-stone-500"
  };

  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg border transition ${tones[tone]} ${compact ? "h-7 w-7" : "h-9 w-9"}`}
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={compact ? 13 : 17} />
    </button>
  );
}

function CompactSubjectTile({ subject }) {
  const StatusIcon = statusStyles[subject.status].icon;

  return (
    <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate font-bold text-stone-950">
          {subject.name}
        </p>
        <StatusIcon className={statusStyles[subject.status].text} size={18} />
      </div>
      <p className="mt-3 text-2xl font-extrabold text-stone-950">
        {formatPercent(subject.attendancePercentage)}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
        <div
          className={`h-full ${statusStyles[subject.status].bar}`}
          style={{ width: `${Math.min(subject.attendancePercentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

function InsightCard({ compact = false, icon: Icon, label, value, detail }) {
  return (
    <article className={`rounded-lg border border-stone-200 bg-white shadow-sm ${compact ? "p-3" : "p-5"}`}>
      <Icon className="text-teal-700" size={compact ? 18 : 22} />
      <p className={`${compact ? "mt-2 text-xs" : "mt-4 text-sm"} font-semibold uppercase tracking-wide text-stone-500`}>
        {label}
      </p>
      <p className={`${compact ? "mt-1 text-lg" : "mt-2 text-2xl"} truncate font-extrabold text-stone-950`}>
        {value}
      </p>
      <p className={`${compact ? "mt-0.5 text-xs" : "mt-1 text-sm"} text-stone-500`}>{detail}</p>
    </article>
  );
}

function SubjectToolbar({
  searchTerm,
  statusFilter,
  onSearchChange,
  onStatusChange,
  totals
}) {
  const filters = [
    { label: "All", count: totals.safe + totals.warning + totals.shortage },
    { label: "Safe", count: totals.safe },
    { label: "Warning", count: totals.warning },
    { label: "Shortage", count: totals.shortage }
  ];

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-3 shadow-sm">
      <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
          <input
            className="w-full rounded-lg border border-stone-200 bg-[#f7f4ee] py-2.5 pl-10 pr-3 text-sm font-medium text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
            placeholder="Search subject"
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>

        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="hidden items-center gap-1 text-sm font-semibold text-stone-500 sm:inline-flex">
            <Filter size={16} />
            Filter
          </span>
          {filters.map((filter) => (
            <button
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-bold transition ${
                statusFilter === filter.label
                  ? "bg-stone-950 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
              key={filter.label}
              type="button"
              onClick={() => onStatusChange(filter.label)}
            >
              {filter.label} {filter.count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function FirstTimeSetupCard({ apiMode, onImport, user }) {
  const [notes, setNotes] = useState("");
  const [overallAttendance, setOverallAttendance] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function fileToPayload(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read the selected file."));
      reader.readAsDataURL(file);
    });

    const [, base64 = ""] = String(dataUrl).split(",");
    return {
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      data: base64
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!notes.trim() && !selectedFile) {
      setError("Add attendance details or upload a timetable file first.");
      return;
    }

    setLoading(true);

    try {
      const response = await onImport({
        notes: notes.trim(),
        overallAttendance:
          overallAttendance === "" ? null : Number(overallAttendance),
        file: selectedFile ? await fileToPayload(selectedFile) : null
      });

      setNotice(
        response?.summary
          ? `${response.summary} Imported ${response.subjects?.length || 0} subjects and ${response.timetableEntries?.length || 0} timetable entries.`
          : `Imported ${response.subjects?.length || 0} subjects and ${response.timetableEntries?.length || 0} timetable entries.`
      );
      setNotes("");
      setOverallAttendance("");
      setSelectedFile(null);
    } catch (importError) {
      setError(importError.message || "AI setup import failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            First-time setup
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-stone-950">
            Import your timetable and attendance with AI
          </h2>
          <p className="mt-2 text-sm leading-6 text-stone-500">
            Welcome, {user.userId}. Upload a timetable image or PDF, paste your
            subject attendance details, add your overall attendance if you know it,
            and the app will build your subjects and weekly timetable for you.
          </p>
        </div>
        <div className="rounded-lg bg-[#f7f4ee] px-3 py-2 text-xs font-bold text-stone-600">
          Model: Gemini Pro
        </div>
      </div>

      <form className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_320px]" onSubmit={handleSubmit}>
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-stone-700">
              Attendance details
            </span>
            <textarea
              className="mt-1 min-h-40 w-full rounded-lg border border-stone-300 bg-[#f7f4ee] px-3 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
              placeholder="Example: DSA 34/40, DBMS 76%, Cyber Security 29/31, overall 77.4%."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">
                Upload timetable
              </span>
              <label className="mt-1 flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-stone-300 bg-[#f7f4ee] px-3 py-3 transition hover:border-teal-400 hover:bg-white">
                <span className="min-w-0 truncate text-sm font-medium text-stone-600">
                  {selectedFile ? selectedFile.name : "Image or PDF"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-stone-700 shadow-sm">
                  <Upload size={14} />
                  Choose file
                </span>
                <input
                  className="hidden"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                />
              </label>
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-stone-700">
                Overall attendance
              </span>
              <div className="relative mt-1">
                <input
                  className="w-full rounded-lg border border-stone-300 bg-[#f7f4ee] px-3 py-3 pr-10 text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="77.4"
                  value={overallAttendance}
                  onChange={(event) => setOverallAttendance(event.target.value)}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">
                  %
                </span>
              </div>
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-stone-950 p-2 text-teal-200">
                <Sparkles size={18} />
              </span>
              <div>
                <p className="font-bold text-stone-950">What the importer will do</p>
                <p className="text-xs text-stone-500">
                  Build subjects, percentages, and your weekly timetable.
                </p>
              </div>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              <li>Extract subject names from your upload and notes.</li>
              <li>Set attendance values using counts when available.</li>
              <li>Create timetable days in the same class order it reads.</li>
            </ul>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-4">
            <p className="text-sm font-bold text-stone-950">Status</p>
            <p className="mt-1 text-sm text-stone-500">
              {apiMode === "offline"
                ? "Backend is offline, so AI import is unavailable right now."
                : "Ready to import into this account."}
            </p>
            {notice && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-100">
                {notice}
              </p>
            )}
            {error && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 ring-1 ring-rose-100">
                {error}
              </p>
            )}
          </div>

          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading || apiMode === "offline"}
          >
            {loading ? <RefreshCw className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {loading ? "Importing with Gemini" : "Import with Gemini Pro"}
          </button>
        </div>
      </form>
    </section>
  );
}

function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [signupStep, setSignupStep] = useState("details");
  const [credentials, setCredentials] = useState({
    userId: "",
    password: ""
  });
  const [account, setAccount] = useState({
    userId: "",
    email: "",
    password: ""
  });
  const [otp, setOtp] = useState("");
  const [notice, setNotice] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateCredentials(event) {
    const { name, value } = event.target;
    setCredentials((current) => ({
      ...current,
      [name]: value
    }));
  }

  function updateAccount(event) {
    const { name, value } = event.target;
    setAccount((current) => ({
      ...current,
      [name]: value
    }));
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    setDevOtp("");
    setSignupStep("details");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await authApi.login(credentials);
      onLogin(data.user);
    } catch (apiError) {
      if (
        credentials.userId === "student" &&
        credentials.password === "attend123"
      ) {
        onLogin({ userId: "student", name: "College Student" });
        return;
      }

      setError(apiError.message || "Invalid user ID or password");
    } finally {
      setLoading(false);
    }
  }

  async function requestSignupOtp(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setDevOtp("");
    setLoading(true);

    try {
      const data = await authApi.requestOtp(account);
      setNotice(data.message);
      setDevOtp(data.devOtp || "");
      setSignupStep("otp");
    } catch (apiError) {
      setError(apiError.message || "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function verifySignupOtp(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await authApi.verifyOtp({
        email: account.email,
        otp
      });
      onLogin(data.user);
    } catch (apiError) {
      setError(apiError.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen w-full place-items-center overflow-x-hidden bg-[#f7f4ee] px-3 py-3 text-stone-950 sm:px-4 sm:py-4">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-stone-200 bg-white shadow-soft lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-h-0 flex-col justify-between gap-8 bg-stone-950 p-6 text-white sm:p-8 lg:min-h-[calc(100vh-2rem)] lg:max-h-[760px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-400/10 px-3 py-1.5 text-sm font-semibold text-teal-200 ring-1 ring-teal-300/20">
              <GraduationCap size={16} />
              Smart Attendance Predictor
            </span>
            <h1 className="mt-6 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
              Sign in and keep your exam eligibility under control.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-stone-300">
              A clean student dashboard for attendance, shortage alerts, class
              planning, and subject-wise prediction.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <LoginFeature icon={ShieldCheck} label="Eligibility score" />
            <LoginFeature icon={BarChart3} label="Analytics" />
            <LoginFeature icon={CalendarCheck2} label="Daily tracking" />
          </div>
        </div>

        <div className="min-w-0 p-5 sm:p-6 lg:max-h-[760px] lg:overflow-y-auto">
          <div className="mb-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              {mode === "login" ? <LockKeyhole size={24} /> : <UserPlus size={24} />}
            </span>
            <h2 className="mt-5 text-2xl font-extrabold text-stone-950">
              {mode === "login" ? "Student login" : "Create account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">
              {mode === "login"
                ? "Enter your user ID and password to open the attendance dashboard."
                : "Verify your email with an OTP before your account is created."}
            </p>

            <div className="mt-5 grid grid-cols-2 rounded-lg bg-[#f7f4ee] p-1">
              <button
                className={`rounded-md px-3 py-2 text-sm font-bold transition ${
                  mode === "login"
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-500 hover:text-stone-800"
                }`}
                type="button"
                onClick={() => switchMode("login")}
              >
                Login
              </button>
              <button
                className={`rounded-md px-3 py-2 text-sm font-bold transition ${
                  mode === "signup"
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-500 hover:text-stone-800"
                }`}
                type="button"
                onClick={() => switchMode("signup")}
              >
                Create
              </button>
            </div>
          </div>

          {mode === "login" ? (
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <AuthInput
                  label="User ID"
                  name="userId"
                  placeholder="student"
                  value={credentials.userId}
                  onChange={updateCredentials}
                  autoComplete="username"
                />
                <AuthInput
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="attend123"
                  value={credentials.password}
                  onChange={updateCredentials}
                  autoComplete="current-password"
                />
              </div>

              {error && <AuthError message={error} />}

              <AuthButton
                icon={LogIn}
                loading={loading}
                loadingText="Checking login"
                text="Login"
              />

              <div className="mt-5 rounded-lg bg-[#f7f4ee] p-4 text-sm text-stone-600">
                <p className="font-bold text-stone-800">Demo credentials</p>
                <p className="mt-1">User ID: student</p>
                <p>Password: attend123</p>
              </div>
            </form>
          ) : signupStep === "details" ? (
            <form onSubmit={requestSignupOtp}>
              <div className="space-y-4">
                <AuthInput
                  label="User ID"
                  name="userId"
                  placeholder="Example: akshat123"
                  value={account.userId}
                  onChange={updateAccount}
                  autoComplete="username"
                />
                <AuthInput
                  label="Email ID"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={account.email}
                  onChange={updateAccount}
                  autoComplete="email"
                />
                <AuthInput
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={account.password}
                  onChange={updateAccount}
                  autoComplete="new-password"
                />
              </div>

              {error && <AuthError message={error} />}
              {notice && <AuthNotice message={notice} />}

              <AuthButton
                icon={UserPlus}
                loading={loading}
                loadingText="Sending OTP"
                text="Send OTP"
              />
            </form>
          ) : (
            <form onSubmit={verifySignupOtp}>
              <div className="rounded-lg border border-teal-100 bg-teal-50 p-4 text-sm text-teal-800">
                OTP sent to <span className="font-bold">{account.email}</span>.
                It expires in 10 minutes.
              </div>

              {devOtp && (
                <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
                  Dev OTP: <span className="font-bold">{devOtp}</span>
                </div>
              )}

              <div className="mt-4 space-y-4">
                <AuthInput
                  label="Enter OTP"
                  name="otp"
                  placeholder="6-digit code"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  inputMode="numeric"
                />
              </div>

              {error && <AuthError message={error} />}

              <AuthButton
                icon={KeyRound}
                loading={loading}
                loadingText="Verifying OTP"
                text="Verify and create account"
              />

              <button
                className="mt-3 w-full rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-bold text-stone-700 transition hover:bg-stone-50"
                type="button"
                onClick={() => {
                  setSignupStep("details");
                  setOtp("");
                  setError("");
                }}
              >
                Change details
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

function AuthInput({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
  inputMode
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-stone-700">{label}</span>
      <input
        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-3 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        inputMode={inputMode}
        required
      />
    </label>
  );
}

function AuthButton({ icon: Icon, loading, loadingText, text }) {
  return (
    <button
      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
      type="submit"
      disabled={loading}
    >
      {loading ? <RefreshCw className="animate-spin" size={18} /> : <Icon size={18} />}
      {loading ? loadingText : text}
    </button>
  );
}

function AuthError({ message }) {
  return (
    <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-rose-100">
      {message}
    </p>
  );
}

function AuthNotice({ message }) {
  return (
    <p className="mt-4 rounded-lg bg-teal-50 px-3 py-2 text-sm font-medium text-teal-800 ring-1 ring-teal-100">
      {message}
    </p>
  );
}

function LoginFeature({ icon: Icon, label }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-4">
      <Icon className="text-teal-200" size={20} />
      <p className="mt-3 text-sm font-semibold text-white">{label}</p>
    </div>
  );
}

function Hero({ apiMode, onLogout, prioritySubject, subjectCount, totals, user }) {
  const safeOverall = totals.overallPercentage >= totals.averageRequired;

  return (
    <section className="border-b border-stone-200 bg-[#fffaf2]">
      <div className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-5 xl:max-w-7xl">
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[1.05fr_0.95fr] xl:items-stretch">
          <div className="flex min-w-0 flex-col justify-between rounded-lg border border-stone-200 bg-white p-5 shadow-soft sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800 ring-1 ring-teal-100">
                  <GraduationCap size={16} />
                  Smart Attendance Predictor
                </span>
                <ConnectionPill apiMode={apiMode} />
                <span className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1.5 text-sm font-semibold text-stone-700 ring-1 ring-stone-200">
                  {user.userId}
                </span>
              </div>
              <h1 className="mt-5 max-w-3xl text-3xl font-extrabold leading-tight text-stone-950 sm:text-4xl">
                Know if you are exam-ready before attendance gets stressful.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-stone-600">
                Track every subject, spot shortages early, and see exactly how many
                classes to attend or skip while staying eligible.
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <MiniMetric
                icon={CalendarCheck2}
                label="Classes attended"
                value={`${totals.attendedClasses}/${totals.totalClasses}`}
              />
              <MiniMetric
                icon={ShieldCheck}
                label="Safe subjects"
                value={`${totals.safe}/${subjectCount}`}
              />
              <MiniMetric
                icon={Clock3}
                label="Needs attention"
                value={totals.warning + totals.shortage}
              />
            </div>
            <button
              className="mt-5 inline-flex w-fit items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-50"
              type="button"
              onClick={onLogout}
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>

          <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-950 p-5 text-white shadow-soft sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-teal-200">
                  Eligibility score
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {safeOverall ? "You are holding the line." : "Attendance needs focus."}
                </h2>
              </div>
              <span
                className={`rounded-lg p-3 ${
                  safeOverall
                    ? "bg-emerald-400/15 text-emerald-200"
                    : "bg-amber-400/15 text-amber-200"
                }`}
              >
                {safeOverall ? <ShieldCheck size={24} /> : <AlertTriangle size={24} />}
              </span>
            </div>

            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
              <ProgressRing
                percentage={totals.overallPercentage}
                label="Overall"
                size="large"
              />
              <div className="w-full space-y-4">
                <ScoreLine
                  label="Minimum average"
                  value={formatPercent(totals.averageRequired)}
                />
                <ScoreLine label="Total subjects" value={subjectCount} />
                <ScoreLine
                  label="Priority subject"
                  value={prioritySubject ? prioritySubject.name : "All clear"}
                />
                <div className="rounded-lg border border-white/10 bg-white/5 p-4">
                  <p className="text-sm text-stone-300">
                    {prioritySubject
                      ? `${prioritySubject.name} needs ${
                          prioritySubject.classesNeeded ?? "more"
                        } more attended classes to become safe.`
                      : "Every subject is currently above the required attendance."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ConnectionPill({ apiMode }) {
  const connected = apiMode === "connected";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
        connected
          ? "bg-emerald-50 text-emerald-800 ring-emerald-100"
          : "bg-amber-50 text-amber-800 ring-amber-100"
      }`}
    >
      {connected ? <Database size={15} /> : <WifiOff size={15} />}
      {connected ? "MongoDB connected" : "Sample mode"}
    </span>
  );
}

function MiniMetric({ compact = false, icon: Icon, label, value }) {
  return (
    <div className={`rounded-lg border border-stone-200 bg-[#f7f4ee] ${compact ? "p-2.5" : "p-4"}`}>
      <Icon className="text-teal-700" size={compact ? 16 : 20} />
      <p className={`${compact ? "mt-1.5 text-xs" : "mt-3 text-sm"} font-medium text-stone-500`}>{label}</p>
      <p className={`${compact ? "mt-0.5 text-lg" : "mt-1 text-2xl"} font-bold text-stone-950`}>{value}</p>
    </div>
  );
}

function ScoreLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-stone-300">{label}</span>
      <span className="min-w-0 truncate text-right text-sm font-semibold text-white">
        {value}
      </span>
    </div>
  );
}

function ProgressRing({ percentage, label, size = "normal" }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const normalized = Math.max(0, Math.min(Number(percentage || 0), 100));
  const dashOffset = circumference - (normalized / 100) * circumference;
  const dimensions = size === "large" ? "h-36 w-36 sm:h-40 sm:w-40" : "h-28 w-28";
  const textSize = size === "large" ? "text-3xl" : "text-xl";

  return (
    <div className={`relative grid shrink-0 place-items-center ${dimensions}`}>
      <svg className="h-full w-full -rotate-90" viewBox="0 0 110 110">
        <circle
          cx="55"
          cy="55"
          fill="none"
          r={radius}
          stroke="currentColor"
          strokeWidth="10"
          className="text-white/10"
        />
        <circle
          cx="55"
          cy="55"
          fill="none"
          r={radius}
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          strokeWidth="10"
          className="text-teal-300 transition-all duration-700"
        />
      </svg>
      <div className="absolute text-center">
        <p className={`${textSize} font-extrabold`}>{formatPercent(normalized)}</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-stone-300">
          {label}
        </p>
      </div>
    </div>
  );
}

function SubjectForm({
  form,
  editingId,
  saving,
  message,
  onChange,
  onReset,
  onSubmit
}) {
  const preview = decorateSubject({
    _id: "preview",
    name: form.name || "New subject",
    totalClasses: Number(form.totalClasses) || 0,
    attendedClasses: Number(form.attendedClasses) || 0,
    requiredPercentage: Number(form.requiredPercentage) || 75
  });
  const PreviewIcon = statusStyles[preview.status].icon;

  return (
    <form
      onSubmit={onSubmit}
      className="h-fit rounded-lg border border-stone-200 bg-white p-4 shadow-soft"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-stone-950 p-2 text-white">
            <BookOpen size={18} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-stone-950">
              {editingId ? "Edit subject" : "Add subject"}
            </h2>
            <p className="text-xs font-medium text-stone-500">
              Quick entry with live prediction.
            </p>
          </div>
        </div>
        {editingId && (
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition hover:bg-stone-50"
            type="button"
            aria-label="Cancel editing"
            title="Cancel editing"
            onClick={onReset}
          >
            <X size={17} />
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Subject name</span>
          <input
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
            name="name"
            placeholder="Example: Mathematics"
            value={form.name}
            onChange={onChange}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <NumberInput
            label="Total classes"
            name="totalClasses"
            value={form.totalClasses}
            onChange={onChange}
          />
          <NumberInput
            label="Classes attended"
            name="attendedClasses"
            value={form.attendedClasses}
            onChange={onChange}
          />
        </div>

        <NumberInput
          label="Minimum required"
          name="requiredPercentage"
          value={form.requiredPercentage}
          onChange={onChange}
          min={1}
          max={100}
          suffix="%"
        />
      </div>

      <div className={`mt-4 rounded-lg border ${statusStyles[preview.status].border} bg-gradient-to-br ${statusStyles[preview.status].card} p-3.5`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Live prediction
            </p>
            <p className="mt-1 text-xl font-bold text-stone-950">
              {formatPercent(preview.attendancePercentage)}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ring-1 ${statusStyles[preview.status].badge}`}
          >
            <PreviewIcon size={14} />
            {preview.status}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80">
          <div
            className={`h-full rounded-full ${statusStyles[preview.status].bar}`}
            style={{ width: `${Math.min(preview.attendancePercentage, 100)}%` }}
          />
        </div>
        <p className="mt-3 text-xs leading-5 text-stone-600">
          {preview.status === "Safe"
            ? `You can miss ${preview.classesCanBunk} class${
                preview.classesCanBunk === 1 ? "" : "es"
              } and stay eligible.`
            : `Attend ${preview.classesNeeded ?? "more"} upcoming class${
                preview.classesNeeded === 1 ? "" : "es"
              } to reach the target.`}
        </p>
      </div>

      {message && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 ring-1 ring-amber-100">
          {message}
        </p>
      )}

      <button
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={saving}
        type="submit"
      >
        {saving ? <RefreshCw className="animate-spin" size={18} /> : <Plus size={18} />}
        {saving ? "Saving subject" : editingId ? "Update subject" : "Add subject"}
      </button>
    </form>
  );
}

function NumberInput({ label, name, value, onChange, min = 0, max, suffix }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-stone-700">{label}</span>
      <div className="relative mt-1">
        <input
          className={`w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100 ${
            suffix ? "pr-9" : ""
          }`}
          name={name}
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={onChange}
          required
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function FocusPanel({ compact = false, prioritySubject, totals }) {
  return (
    <section className={`rounded-lg border border-stone-200 bg-stone-950 text-white shadow-soft ${compact ? "p-3" : "p-5"}`}>
      <div className="flex items-center gap-3">
        <span className={`rounded-lg bg-white/10 text-teal-200 ${compact ? "p-1.5" : "p-2"}`}>
          <Sparkles size={compact ? 16 : 19} />
        </span>
        <div>
          <h2 className={`${compact ? "text-sm" : "text-lg"} font-bold`}>Today&apos;s focus</h2>
          <p className={`${compact ? "text-xs" : "text-sm"} text-stone-300`}>A quick action plan from your data.</p>
        </div>
      </div>

      <div className={`${compact ? "mt-3 p-2.5" : "mt-5 p-4"} rounded-lg border border-white/10 bg-white/5`}>
        {prioritySubject ? (
          <>
            <p className={`${compact ? "text-xs" : "text-sm"} font-medium text-stone-300`}>Start with</p>
            <p className={`${compact ? "mt-1 text-base" : "mt-1 text-xl"} font-bold`}>{prioritySubject.name}</p>
            <p className={`${compact ? "mt-2 text-xs leading-4" : "mt-3 text-sm leading-6"} text-stone-300`}>
              Current attendance is {formatPercent(prioritySubject.attendancePercentage)}.
              Attend {prioritySubject.classesNeeded ?? "more"} class
              {prioritySubject.classesNeeded === 1 ? "" : "es"} to cross{" "}
              {prioritySubject.requiredPercentage}%.
            </p>
          </>
        ) : (
          <>
            <p className={`${compact ? "text-base" : "text-xl"} font-bold`}>All subjects are safe.</p>
            <p className={`${compact ? "mt-2 text-xs leading-4" : "mt-3 text-sm leading-6"} text-stone-300`}>
              Overall attendance is {formatPercent(totals.overallPercentage)}.
              Keep updating classes after each day.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function Analytics({ compact = false, subjects, totals }) {
  const maxTotal = Math.max(...subjects.map((subject) => subject.totalClasses), 1);
  const chartRows = subjects.slice(0, compact ? 5 : 6);
  const compactRows = subjects.slice(0, 4);
  const statusData = [
    { label: "Safe", value: totals.safe, color: "bg-emerald-500" },
    { label: "Warning", value: totals.warning, color: "bg-amber-500" },
    { label: "Shortage", value: totals.shortage, color: "bg-rose-500" }
  ];

  return (
    <section className={`min-w-0 rounded-lg border border-stone-200 bg-white shadow-soft ${compact ? "flex h-full min-h-0 flex-col p-3" : "p-4 sm:p-5"}`}>
      <div className={`flex flex-col md:flex-row md:items-start md:justify-between ${compact ? "gap-2" : "gap-4"}`}>
        <div>
          <p className={`${compact ? "text-xs" : "text-sm"} font-semibold uppercase tracking-wide text-stone-500`}>
            Analytics
          </p>
          <h2 className={`${compact ? "mt-0.5 text-base" : "mt-1 text-2xl"} font-bold text-stone-950`}>
            Attendance health overview
          </h2>
        </div>
        <div className={`rounded-lg bg-[#f7f4ee] text-teal-700 ${compact ? "p-1.5" : "p-2"}`}>
          <BarChart3 size={compact ? 18 : 22} />
        </div>
      </div>

      <div className={`${compact ? "mt-3 flex-1 gap-3 overflow-hidden" : "mt-5 gap-4"} grid min-w-0 ${compact ? "min-h-0 lg:grid-cols-[0.85fr_minmax(0,1.15fr)]" : "lg:grid-cols-[0.9fr_minmax(0,1.1fr)]"}`}>
        <div className={`rounded-lg border border-stone-200 bg-[#fffaf2] ${compact ? "p-3" : "p-4"}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`${compact ? "text-xs" : "text-sm"} font-semibold text-stone-500`}>Overall</p>
              <p className={`${compact ? "mt-0.5 text-2xl" : "mt-1 text-3xl"} font-extrabold text-stone-950`}>
                {formatPercent(totals.overallPercentage)}
              </p>
            </div>
            <ProgressRing percentage={totals.overallPercentage} label="Score" size={compact ? "normal" : "large"} />
          </div>
          <div className={`${compact ? "mt-3 gap-1.5" : "mt-5 gap-2"} grid grid-cols-3`}>
            {statusData.map((item) => (
              <div className={`rounded-lg bg-white text-center ${compact ? "p-2" : "p-3"}`} key={item.label}>
                <div
                  className={`mx-auto mb-2 h-2 w-8 rounded-full ${item.color}`}
                />
                <p className={`${compact ? "text-base" : "text-xl"} font-bold text-stone-950`}>{item.value}</p>
                <p className="text-xs font-medium text-stone-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-lg border border-stone-200 ${compact ? "flex min-h-0 flex-col p-3" : "p-4"}`}>
          <div className={`${compact ? "mb-2" : "mb-4"} flex items-center justify-between gap-3`}>
            <div>
              <p className={`${compact ? "text-xs" : "text-sm"} font-semibold text-stone-700`}>
                Subject comparison
              </p>
              <p className="text-xs text-stone-500">Teal is attended, gray is conducted.</p>
            </div>
            <Activity className="text-teal-700" size={compact ? 16 : 20} />
          </div>

          <div className={`flex max-w-full items-end overflow-x-auto pb-1 ${compact ? "h-32 gap-2" : "h-48 gap-3"}`}>
            {chartRows.map((subject) => (
              <div
                className={`flex h-full flex-1 flex-col items-center justify-end ${compact ? "min-w-12 gap-1.5" : "min-w-16 gap-2"}`}
                key={subject._id}
                title={`${subject.name}: ${subject.attendedClasses}/${subject.totalClasses}`}
              >
                <div className={`flex w-full items-end justify-center gap-1 rounded-lg bg-stone-50 ${compact ? "h-24 px-1.5 pb-1.5" : "h-32 px-2 pb-2"}`}>
                  <div
                    className={`${compact ? "w-3" : "w-4"} rounded-t bg-teal-500`}
                    style={{
                      height: `${Math.max((subject.attendedClasses / maxTotal) * 104, 8)}px`
                    }}
                  />
                  <div
                    className={`${compact ? "w-3" : "w-4"} rounded-t bg-stone-300`}
                    style={{
                      height: `${Math.max((subject.totalClasses / maxTotal) * 104, 8)}px`
                    }}
                  />
                </div>
                <span className={`w-full truncate text-center font-semibold text-stone-500 ${compact ? "text-[10px]" : "text-xs"}`}>
                  {subject.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {compact ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {compactRows.map((subject) => (
            <div className="rounded-lg bg-[#f7f4ee] px-2.5 py-2" key={subject._id}>
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-[11px] font-bold text-stone-700">
                  {subject.name}
                </p>
                <span className={`shrink-0 text-[11px] font-bold ${statusStyles[subject.status].text}`}>
                  {formatPercent(subject.attendancePercentage)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full ${statusStyles[subject.status].bar}`}
                  style={{ width: `${Math.min(subject.attendancePercentage, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {subjects.map((subject) => (
            <CompactProgress key={subject._id} subject={subject} />
          ))}
        </div>
      )}
    </section>
  );
}

function CompactProgress({ subject }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-semibold text-stone-700">
          {subject.name}
        </span>
        <span className={`shrink-0 font-bold ${statusStyles[subject.status].text}`}>
          {formatPercent(subject.attendancePercentage)}
        </span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-stone-100">
        <div
          className={`h-full ${statusStyles[subject.status].bar}`}
          style={{ width: `${Math.min(subject.attendancePercentage, 100)}%` }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-stone-900/50"
          style={{ left: `${Math.min(subject.requiredPercentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

function SubjectCard({
  subject,
  onEdit,
  onDelete
}) {
  const StatusIcon = statusStyles[subject.status].icon;
  const missedClasses = Number(subject.totalClasses) - Number(subject.attendedClasses);

  return (
    <article
      className={`overflow-hidden rounded-lg border ${statusStyles[subject.status].border} bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft`}
    >
      <div className="grid gap-2 p-2 sm:grid-cols-[64px_minmax(0,1fr)_56px] sm:items-start">
        <div className="flex items-stretch gap-1">
          <div className={`w-1 rounded-full ${statusStyles[subject.status].bar}`} />
          <div className="grid min-h-[56px] w-full max-w-[58px] place-items-center rounded-lg bg-[#f7f4ee] px-1 py-1.5 text-center">
            <div>
              <p className={`text-base font-extrabold ${statusStyles[subject.status].text}`}>
                {Number(subject.attendancePercentage || 0).toFixed(1)}
              </p>
              <div className="mx-auto mt-0.5 h-0.5 w-6 rounded-full bg-stone-300" />
              <p className="mt-0.5 text-sm font-extrabold text-stone-950">
                {subject.requiredPercentage}
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-bold text-stone-950">
                {subject.name}
              </h3>
              <p className="mt-0.5 text-[11px] font-medium leading-4 text-stone-700">
                {subject.status === "Safe"
                  ? `can miss ${subject.classesCanBunk} lecture${
                      Number(subject.classesCanBunk) === 1 ? "" : "s"
                    }`
                  : subject.classesNeeded === null
                    ? "track upcoming lectures"
                    : `need to attend ${subject.classesNeeded} lecture${
                        Number(subject.classesNeeded) === 1 ? "" : "s"
                      }`}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold ring-1 ${statusStyles[subject.status].badge}`}
            >
              <StatusIcon size={10} />
              {subject.status}
            </span>
          </div>

          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
            <div
              className={`h-full rounded-full ${statusStyles[subject.status].bar}`}
              style={{ width: `${Math.min(subject.attendancePercentage, 100)}%` }}
            />
          </div>

          <div className="mt-1.5 grid grid-cols-3 gap-1 text-[10px]">
            <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] px-1.5 py-1">
              <p className="font-bold uppercase tracking-wide text-stone-500">Stats</p>
              <p className="mt-0.5 font-semibold text-stone-700">
                {subject.attendedClasses}/{subject.totalClasses}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] px-1.5 py-1">
              <p className="font-bold uppercase tracking-wide text-stone-500">Need</p>
              <p className="mt-0.5 font-semibold text-stone-700">
                {subject.classesNeeded === null ? "N/A" : subject.classesNeeded}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] px-1.5 py-1">
              <p className="font-bold uppercase tracking-wide text-stone-500">Gap</p>
              <p className={`mt-0.5 font-extrabold ${statusStyles[subject.status].text}`}>
                {subject.gap >= 0 ? "+" : ""}
                {subject.gap.toFixed(1)}%
              </p>
            </div>
          </div>

          <p className="mt-1 text-[10px] text-stone-500">
            Miss: {missedClasses}
            <span className="mx-1 text-stone-300">|</span>
            Can miss: {subject.classesCanBunk}
            <span className="mx-1 text-stone-300">|</span>
            Target: {subject.requiredPercentage}%
          </p>
        </div>

        <div className="flex items-start justify-end gap-1 sm:flex-col sm:justify-self-end">
            <button
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-300 text-stone-600 transition hover:bg-stone-50"
              type="button"
              aria-label={`Edit ${subject.name}`}
              title="Edit subject"
              onClick={() => onEdit(subject)}
            >
              <Edit3 size={11} />
            </button>
            <button
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50"
              type="button"
              aria-label={`Delete ${subject.name}`}
              title="Delete subject"
              onClick={() => onDelete(subject._id)}
            >
              <Trash2 size={11} />
            </button>
        </div>
      </div>
    </article>
  );
}

function ActionStat({ label, value, hint }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-[#f7f4ee] p-1.5">
      <p className="text-[9px] font-bold uppercase tracking-wide text-stone-500">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-extrabold text-stone-950">{value}</p>
      <p className="text-[9px] text-stone-500">{hint}</p>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((item) => (
        <div
          className="h-40 animate-pulse rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
          key={item}
        >
          <div className="h-5 w-1/3 rounded bg-stone-100" />
          <div className="mt-4 h-7 w-1/2 rounded bg-stone-100" />
          <div className="mt-3 h-4 w-2/3 rounded bg-stone-100" />
          <div className="mt-5 h-3 rounded-full bg-stone-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center shadow-sm">
      <BookOpen className="mx-auto text-teal-700" size={34} />
      <h3 className="mt-4 text-xl font-bold text-stone-950">No subjects yet</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500">
        Add your first subject to calculate attendance, eligibility status, and
        bunk allowance.
      </p>
    </div>
  );
}

function NoResults({ onClear }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-8 text-center shadow-sm">
      <Search className="mx-auto text-stone-400" size={34} />
      <h3 className="mt-4 text-xl font-bold text-stone-950">No matching subjects</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500">
        Try a different subject name or status filter.
      </p>
      <button
        className="mt-4 rounded-lg bg-stone-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800"
        type="button"
        onClick={onClear}
      >
        Clear filters
      </button>
    </div>
  );
}

export default App;
