import { useState } from "react";
import { BirthdayExperience } from "../components/birthday/BirthdayExperience";
import { useCouple } from "../lib/couple/context";

export default function BirthdayMemories() {
  const shared = useCouple();
  const [photos] = useState(() => ({
    left: localStorage.getItem("left_photo"),
    right: localStorage.getItem("right_photo"),
  }));

  return <BirthdayExperience leftPhoto={shared.configured ? shared.snapshot?.photos.left ?? null : photos.left} rightPhoto={shared.configured ? shared.snapshot?.photos.right ?? null : photos.right} />;
}
