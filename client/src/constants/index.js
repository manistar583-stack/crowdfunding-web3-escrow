import { createCampaign, dashboard, logout, payment, profile } from "../assets";

export const CAMPAIGN_CATEGORIES = [
  "Community Projects",
  "Student Ventures",
  "Social Causes",
  "Creative Work",
  "Early-Stage Ideas",
  "Education",
  "Other",
];

export const navlinks = [
  {
    name: "dashboard",
    label: "All Campaigns",
    imgUrl: dashboard,
    link: "/",
  },
  {
    name: "campaign",
    label: "Create Campaign",
    imgUrl: createCampaign,
    link: "/create-campaign",
  },
  {
    name: "contributions",
    label: "My Contributions",
    imgUrl: payment,
    link: "/profile?tab=backed",
  },
  {
    name: "profile",
    label: "My Campaigns",
    imgUrl: profile,
    link: "/profile",
  },
  {
    name: "logout",
    label: "Disconnect Wallet",
    imgUrl: logout,
    link: "/",
    isAction: true,
  },
];
