export default function BackgroundBlobs() {
  return (
    <>
      <div className="blob bg-emerald-600 w-[500px] h-[500px] -top-40 -left-40" />
      <div className="blob bg-teal-500 w-[400px] h-[400px] top-1/3 -right-40" style={{ animationDelay: '-7s' }} />
      <div className="blob bg-cyan-500 w-[350px] h-[350px] bottom-0 left-1/3" style={{ animationDelay: '-14s' }} />
    </>
  );
}
