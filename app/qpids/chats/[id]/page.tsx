"use client";

import { useParams } from "next/navigation";
import ChatBox from "../ChatBox";

export default function ChatThread() {
  const { id } = useParams<{ id: string }>();
  return <ChatBox id={id} />;
}
