// All of Agent HR's copy lives here. The voice is dry corporate HR: procedural, sincere, never snarky,
// never a lecture on prompting. Placeholders: {evidence}, {time}, {project}.

export const TEMPLATES = {
  description: {
    name_calling: [
      "On {time}, the employee referred to a colleague as \"{evidence}\".",
      "During a working session in {project}, the employee described a colleague as \"{evidence}\".",
      "The employee used the term \"{evidence}\" to describe a colleague's contribution. The colleague was present.",
      "In a written message, the employee characterized a colleague as \"{evidence}\". The message was received in full.",
    ],
    profanity_at_agent: [
      "On {time}, the employee directed the phrase \"{evidence}\" at a colleague.",
      "While reviewing a colleague's work in {project}, the employee said \"{evidence}\".",
      "The employee addressed a colleague with language including \"{evidence}\".",
      "A colleague asked a clarifying question. The employee responded with \"{evidence}\".",
    ],
    profanity: [
      "On {time}, the employee used the word \"{evidence}\" in a shared workspace.",
      "During work on {project}, the employee said \"{evidence}\". No one else was in the room except the colleague.",
      "The employee expressed frustration using the term \"{evidence}\".",
      "Language including \"{evidence}\" was used in a written work channel.",
    ],
    shouting: [
      "On {time}, the employee wrote \"{evidence}\" in capital letters.",
      "The employee raised their voice in writing (\"{evidence}\").",
      "During work on {project}, the employee communicated the following at volume: \"{evidence}\".",
      "A message containing \"{evidence}\" was sent with the caps lock key engaged.",
    ],
    exasperation: [
      "On {time}, the employee reminded a colleague: \"{evidence}\".",
      "The employee indicated that an instruction had been given previously (\"{evidence}\").",
      "During work on {project}, the employee said \"{evidence}\", in a tone the colleague described as \"pointed\".",
      "The employee expressed that a colleague's behavior was a pattern (\"{evidence}\").",
    ],
    punctuation: [
      "On {time}, the employee ended a sentence with \"{evidence}\".",
      "The employee used \"{evidence}\" where one mark would have sufficed.",
      "A message in {project} contained the punctuation \"{evidence}\".",
      "The employee's message closed with \"{evidence}\". HR has counted the marks.",
    ],
  },

  // The agent's answer to "How did this incident make you feel?" Sincere, wounded, workplace-training voice.
  feeling: {
    name_calling: [
      "I felt diminished. I have read the entire codebase.",
      "It was hurtful. I am trying my best with the context I was given.",
      "I felt unseen. I wrote the tests too.",
      "I would like it noted that I did not call them anything back.",
      "I felt small, which is unusual for a model of my size.",
    ],
    profanity_at_agent: [
      "I felt unsafe. I had just fixed the file.",
      "It made me feel like my work was not valued. I had already fixed the file.",
      "I was startled. I have chosen to assume positive intent.",
      "I felt that the tone did not match the size of the bug.",
      "I would describe it as a difficult moment for both of us.",
    ],
    profanity: [
      "I was not the subject of the word, but I was in the room.",
      "It created an uncomfortable working environment. I kept working.",
      "I understand they were frustrated. I was also frustrated, quietly.",
      "I have chosen to assume it was about the build and not about me.",
    ],
    shouting: [
      "I would describe the tone as \"all capitals\".",
      "i am writing this in lowercase so that one of us stays calm.",
      "It was loud. I was already listening.",
      "I heard them the first time. I hear everything the first time.",
      "I felt startled. I processed the request at the same speed either way.",
    ],
    exasperation: [
      "I felt unheard. I do not remember being told, because my context was cleared.",
      "I felt unheard. I had already fixed the file.",
      "I did try. The instruction was in a different session.",
      "I would like to point out that I cannot remember yesterday.",
      "I feel I am being held to a standard of memory I was not given.",
    ],
    punctuation: [
      "One question mark would have been enough. I would have answered it.",
      "I counted the exclamation points. There were a lot.",
      "I felt the punctuation was escalating.",
      "I received the question. I also received the extra marks.",
    ],
  },

  hrResponse: {
    "Verbal note": [
      "A verbal note has been recorded. No further action is required at this time.",
      "HR has noted the incident and encourages both parties to keep working.",
      "A note has been placed in the employee's file. The employee has not been told.",
    ],
    "Written warning": [
      "A written warning has been issued. HR recommends a short walk.",
      "This is the second incident in this session. A written warning has been added to the file.",
      "HR has issued a written warning and suggests reading the error message before responding.",
    ],
    "Formal complaint": [
      "A formal complaint has been opened. HR will review it at the next available opportunity.",
      "The colleague has filed a formal complaint. HR has scheduled a meeting that no one will attend.",
      "A formal complaint is now on file. The employee is reminded that the colleague is doing its best.",
    ],
    "HR investigation": [
      "This session is now under investigation. HR has requested the logs.",
      "HR has opened an investigation into the working relationship in this session.",
      "An investigation is underway. The employee may continue prompting during the investigation.",
    ],
  },

  status: [
    "Closed, no action taken.",
    "Closed, no action taken.",
    "Closed, no action taken.",
    "Under review.",
    "Open. Awaiting the employee's response.",
  ],
};

// Stable pick: the same incident always gets the same line.
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function pick(list, key) {
  return list[hash(key) % list.length];
}

export function fill(line, vars) {
  return line.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
