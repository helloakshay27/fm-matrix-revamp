import { getUser } from "@/utils/auth";

const ALLOWED_ORGANIZATION_EDITORS = [
  "abhishek.sharma@lockated.com",
  "adhip.shetty@lockated.com",
  "helloakshay27@gmail.com",
  "dev@lockated.com",
  "atharv.karnekar@lockated.com",
  "sumitra.patil@lockated.com",
  "testpulse1@panchshil.com",
  "anjali.lungare@lockated.com",
  "abdul.ghaffar@lockated.com",
];

export const canEditOrganizations = (): boolean => {
  const email = getUser()?.email || "";
  return ALLOWED_ORGANIZATION_EDITORS.includes(email);
};
