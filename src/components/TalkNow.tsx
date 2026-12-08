export default function TalkNow({ onClick, dark }: { onClick: () => void; dark?: boolean }) {
  return (
    <button
      type="button"
      className={`talk-now${dark ? ' on-dark' : ''}`}
      data-testid="talk-now"
      onClick={onClick}
    >
      talk to a person now
    </button>
  );
}
