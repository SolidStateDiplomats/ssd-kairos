import { redirect } from "next/navigation";

export function generateStaticParams() {
  return [{ id: "redirection" }];
}

export default function PageQuestion() {
  redirect("/");
}
