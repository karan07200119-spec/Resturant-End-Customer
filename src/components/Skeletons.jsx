export function MenuSkeleton() {
  return (
    <div className="skel-list" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div className="skel-item" key={i}>
          <div className="skel-text"><div className="skel skel--line w40" /><div className="skel skel--line w70" /><div className="skel skel--line w30" /><div className="skel skel--line w90" /></div>
          <div className="skel skel--img" />
        </div>
      ))}
    </div>
  );
}
