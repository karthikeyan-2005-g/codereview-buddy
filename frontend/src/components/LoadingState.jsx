import { Loader2 } from "lucide-react";

export default function LoadingState({ message = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <Loader2 className="spin" size={24} />
      <p>{message}</p>
    </div>
  );
}
