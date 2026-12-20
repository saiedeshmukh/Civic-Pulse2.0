import {
  Bell,
  Building2,
  FileText,
  ShieldCheck,
  Vote
} from "lucide-react";

export const LP_EASE = [0.22, 1, 0.36, 1];

export const SERVICE_CARDS = [
  {
    key: "roads",
    badge: "Fix it faster",
    title: "Roads & Drainage",
    description:
      "Report potholes, damaged pavements, and blocked storm drains with location pins and photo evidence.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "water",
    badge: "Clean & reliable",
    title: "Water & Sanitation",
    description:
      "Flag pipeline leaks, water shortages, and overflowing waste bins for rapid municipal dispatch.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "lights",
    badge: "Brighter streets",
    title: "Streetlights & Safety",
    description:
      "Keep public walkways well lit and secure by escalating faulty lights and neighborhood hazards.",
    href: "/issues",
    cta: "Explore issues"
  },
  {
    key: "polls",
    badge: "Shape your ward",
    title: "Community & Polls",
    description:
      "Cast one verified vote per proposal and help prioritize local budgets and civic improvements.",
    href: "/polls",
    cta: "Join polls"
  }
];

export const CAPABILITIES = [
  { icon: FileText, label: "Unique Tracking IDs" },
  { icon: Building2, label: "Department Routing" },
  { icon: Bell, label: "Live Status Updates" },
  { icon: Vote, label: "Verified Polls" },
  { icon: ShieldCheck, label: "Public Accountability" }
];

export const WORKFLOW_STEPS = [
  {
    num: "1",
    icon: null,
    title: "Submit with tracking ID",
    text: "Citizens file issues with category, location, and optional photo evidence. The backend assigns a unique tracking ID immediately."
  },
  {
    num: null,
    icon: ShieldCheck,
    title: "Verified department routing",
    text: "Administrators assign the responsible department and enforce valid status transitions from Pending to Resolved."
  },
  {
    num: null,
    icon: Vote,
    title: "Citizen alerts & polls",
    text: "Receive notifications on every status change and cast one verified vote per poll to guide local ward budgets."
  }
];
