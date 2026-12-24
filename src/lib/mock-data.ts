// All data in this file is mock data. Replace these exports with real
// API calls when a backend is added.

export const images = {
  margaret: "/images/margaret.jpg",
  student: "/images/student.jpg",
  illustration: "/images/care-illustration.jpg",
};

export const student = {
  name: "Shaurya Gogia",
  role: "AI Engineer",
  email: "gogia.shaurya777@gmail.com",
  initials: "SG",
};

export const trainer = {
  name: "Dr. Shaurya Gogia",
  role: "Lead care trainer",
  initials: "SG",
  email: "gogia.shaurya777@gmail.com",
  phone: "+91 9910838777",
};

export const patient = {
  name: "Margaret Wilson",
  age: "82 years",
  condition: "Mild memory loss",
  personality: "Gentle, sometimes confused, values independence",
  scenario: "Reluctant to take a shower",
  tags: ["Needs Reassurance", "Gentle Approach", "Values Independence"],
};

export type Sender = "margaret" | "student" | "system";

export interface ChatMessage {
  id: number;
  sender: Sender;
  text: string;
  time: string;
  support?: boolean;
}

export const sampleConversation: ChatMessage[] = [
  {
    id: 1,
    sender: "margaret",
    text: "Oh, hello dear. Have we met before? You have a kind face.",
    time: "10:02 AM",
  },
  {
    id: 2,
    sender: "student",
    text: "Good morning, Margaret. I'm Shaurya, one of the carers here. It's lovely to see you. How are you feeling today?",
    time: "10:02 AM",
  },
  {
    id: 3,
    sender: "margaret",
    text: "A little tired, I think. But it's nice to have some company. Would you sit with me for a while?",
    time: "10:03 AM",
  },
];

export interface MemoryItem {
  id: string;
  label: string;
  detail: string;
}

export interface ScriptedReply {
  text: string;
  memory?: MemoryItem;
}

export { openingLine } from "../../shared/scenario";
export const openingMemory: MemoryItem = {
  id: "roses",
  label: "Loves her rose garden",
  detail: "Her late husband Robert planted the roses.",
};

export const scriptedReplies: ScriptedReply[] = [
  {
    text: "A shower? Oh, I don't think so. I had one yesterday… I think. I can manage on my own.",
    memory: {
      id: "yesterday",
      label: "Believes she showered yesterday",
      detail: "Unsure of timing — avoid correcting her bluntly.",
    },
  },
  {
    text: "It's just so cold in that bathroom. And I don't like being rushed.",
    memory: {
      id: "cold",
      label: "Bathroom feels cold",
      detail: "Warm the room and towels beforehand.",
    },
  },
  {
    text: "Well… if the room was warm, and I could do most of it myself…",
    memory: {
      id: "independent",
      label: "Wants to wash independently",
      detail: "Offer help only where she asks for it.",
    },
  },
  {
    text: "Could we have a cup of tea first? Then perhaps I'll feel more ready.",
    memory: {
      id: "tea",
      label: "Prefers tea before personal care",
      detail: "A familiar routine helps her feel settled.",
    },
  },
  {
    text: "You're very patient with me. Alright, dear — let's try, but slowly.",
    memory: {
      id: "patience",
      label: "Responds well to patience",
      detail: "A calm, unhurried pace builds trust.",
    },
  },
  {
    text: "Thank you for asking me, and not just telling me. That means a great deal.",
  },
];

export const pressuredReply: ScriptedReply = {
  text: "Please don't tell me what to do. I've looked after myself for eighty years, you know.",
  memory: {
    id: "pressure",
    label: "Dislikes being told what to do",
    detail: "Offer choices rather than instructions.",
  },
};

export const voiceSamples = [
  "Would you like me to warm the bathroom up for you first, Margaret?",
  "There's no rush at all. We can go at whatever pace feels right for you.",
  "Would you prefer a shower now, or after a cup of tea?",
];

export const feedback = {
  scores: [
    {
      key: "communication",
      title: "Communication",
      score: 86,
      description: "Clear, warm language with a calm pace. Good use of Margaret's name.",
    },
    {
      key: "consent",
      title: "Consent",
      score: 78,
      description: "You offered choices, but asked permission late in the conversation.",
    },
    {
      key: "dignity",
      title: "Dignity",
      score: 92,
      description: "You protected her independence and never corrected her memory harshly.",
    },
  ],
  strengths: [
    "Opened with a friendly, unhurried greeting",
    "Acknowledged her feelings about the cold bathroom",
    "Supported her wish to wash independently",
  ],
  improvements: [
    "Ask for consent before introducing the shower",
    "Leave longer pauses so Margaret can process",
    "Avoid stacking two questions together",
  ],
  recommendations: [
    "Practise the “offer two choices” technique",
    "Review the module: Consent in personal care",
    "Repeat this scenario with a focus on pacing",
  ],
};

export const sessionHistory = [
  { id: "S-1042", patient: "Margaret Wilson", scenario: "Reluctant to take a shower", date: "18 Dec 2026", duration: "14 min", score: 85, status: "Completed", sample: true },
  { id: "S-1039", patient: "Arthur Bennett", scenario: "Refusing evening medication", date: "15 Dec 2026", duration: "11 min", score: 79, status: "Completed", sample: true },
  { id: "S-1035", patient: "Margaret Wilson", scenario: "Looking for her late husband", date: "11 Dec 2026", duration: "17 min", score: 88, status: "Completed", sample: true },
  { id: "S-1031", patient: "Evelyn Hart", scenario: "Anxious at mealtime", date: "08 Dec 2026", duration: "9 min", score: 72, status: "Reviewed", sample: true },
  { id: "S-1027", patient: "Arthur Bennett", scenario: "Wants to go home at night", date: "03 Dec 2026", duration: "6 min", score: 64, status: "Incomplete", sample: true },
];

export const notifications = [
  { id: 1, title: "Feedback reviewed", body: "Dr. Brooks left a note on session S-1039.", time: "2h ago" },
  { id: 2, title: "New scenario available", body: "“Anxious at mealtime” has been added.", time: "Yesterday" },
  { id: 3, title: "Weekly goal", body: "You're one session away from your goal.", time: "2 days ago" },
];
