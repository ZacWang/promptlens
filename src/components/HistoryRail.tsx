import type { HistoryItem } from "../types";

type Props = {
  history: HistoryItem[];
  activeImage: string;
  onSelect: (item: HistoryItem) => void;
};

export function HistoryRail({ history, activeImage, onSelect }: Props) {
  if (!history.length) return null;
  return (
    <aside className="history-rail">
      {history.map((item) => (
        <button
          key={item.id}
          className={item.imageUrl === activeImage ? "history-card active" : "history-card"}
          onClick={() => onSelect(item)}
          title={item.prompt}
        >
          <img src={item.imageUrl} alt="" />
          <span>{item.changedChip ?? item.createdAt}</span>
        </button>
      ))}
    </aside>
  );
}
