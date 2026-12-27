import type { LegalDocument, LegalText } from "./types";

// Keep the privacy policy in step with what the app does: every service it
// sends something to has to be named here, in both languages.
export const EN: Record<LegalDocument, LegalText> = {
  terms: {
    title: "Terms of use",
    updated: "Updated December 27, 2026",
    intro:
      "Mizuchi matches people who want to learn Japanese together. A group of students makes it for a university course. By creating an account you agree to the points below.",
    sections: [
      {
        title: "Who can use the app",
        points: [
          "You have to be at least 13 years old. If you are under 16, a parent or guardian has to agree.",
          "You are responsible for your password and for what happens in your account.",
        ],
      },
      {
        title: "How to treat each other",
        points: [
          "No harassment, insults, threats or discrimination.",
          "No sexual, violent or illegal content, whether written, spoken or in pictures.",
          "No scams, no mass advertising, and no pretending to be someone else.",
          "Do not ask for or spread private information about others. That includes photos and messages from a chat.",
          "No bots or second accounts to collect ranking points.",
        ],
      },
      {
        title: "What you send",
        points: [
          "Your messages, photos, voice, profile and wishes stay yours. You allow the app to store them and show them to the people they are meant for.",
          "Only send what you have the right to share.",
        ],
      },
      {
        title: "Blocking, reporting and what follows",
        points: [
          "You can block or report someone from their profile or your chat with them. They are not told.",
          "The team can remove content or close accounts that break these rules.",
        ],
      },
      {
        title: "Limits of the app",
        points: [
          "Exams, word meanings, answers from AI partners and automatic scores can be wrong. A result in the app is not an official JLPT result.",
          "The app is still being made, so it can pause, change or end.",
          "Be careful when you meet someone from the app in person.",
        ],
      },
      {
        title: "Leaving, and how to reach us",
        points: [
          "You can delete your account at any time at the bottom of Settings.",
          "When these terms change, the date at the top changes too.",
          "Send questions to the team in Settings → Ideas and bug reports.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    updated: "Updated December 27, 2026",
    intro:
      "This page says what the app stores about you, who can see it, and how to delete it. The app has no ads and does not sell your data.",
    sections: [
      {
        title: "What the app stores",
        points: [
          "Account: your name, email and a one-way hash of your password. If you sign in with Google, the app gets your name, email and picture from Google.",
          "Profile: level, bio, interests, city, avatar and name card.",
          "Chats: messages, photos, voice messages, reactions and game results.",
          "Activity: friends, likes, exam results, points, stamps, wishes, who you blocked, and the reports and feedback you send.",
          "A device code for notifications, if you allow them.",
        ],
      },
      {
        title: "Location, microphone and camera",
        points: [
          "Your location is only used to find the nearest city, right on your device. Only the name of the city is sent, never your coordinates.",
          "The microphone is only on while you record a voice message, say a word in a game, repeat the sentence of a review card, or practice speaking. The server scores speaking practice and drops the recording; only the scores are stored. A repeated sentence is compared with the sample and dropped, and nothing about it is stored.",
          "The camera is only on while you take a photo to send or play the object hunt. The server looks at hunt photos and drops them right away.",
          "The location and device details inside a photo are removed before it is stored.",
        ],
      },
      {
        title: "Who can see it",
        points: [
          "Other users see your name, avatar, name card, level, bio, interests, points, likes and stamps.",
          "They also see your city and whether you are online, unless you hide them in Settings → Privacy.",
          "Only the two people in a chat see its messages, photos and voice messages. They are not end-to-end encrypted, so the team can look at them when it handles a report.",
          "Everyone who climbs to the Milky Way can read the wishes there.",
          "People you blocked do not see you anywhere in the app.",
        ],
      },
      {
        title: "Services by others",
        points: [
          "Microsoft Azure: where the server and the data are.",
          "Azure AI Speech by Microsoft: gets the sentence of a card to read it aloud, and your voice when you repeat it.",
          "Google: signing in with Google, and the emails with codes to reset a password.",
          "Google Gemini: gets the text when you look up a word in a reading or ask the app to write sentences about your day, and the latest messages when you chat with an AI practice partner.",
          "GIPHY and OtakuGIFs: get the words you search for, and your network address when a GIF loads.",
          "Expo, Google and Apple: deliver notifications to your phone, with the sender's name and a preview.",
          "The speech recognition of your phone or browser: gets your voice when you say a word in a game.",
        ],
      },
      {
        title: "How long it is kept, and how to delete it",
        points: [
          "Your data is kept until you delete your account at the bottom of Settings.",
          "Your profile, messages, photos, voice messages, friends and points are then deleted from the server, also for the people you chatted with.",
          "Reports and feedback you sent are kept, but no longer linked to you.",
          "Review cards and speaking practice recordings are only on your device, and go away when you remove the app.",
        ],
      },
      {
        title: "Your choices, and how to reach us",
        points: [
          "You can see and change your details in your profile, and turn off each kind of notification in Settings.",
          "The app is not for children under 13. If you know of such an account, report it so the team can remove it.",
          "Send questions about your data to the team in Settings → Ideas and bug reports.",
        ],
      },
    ],
  },
};
