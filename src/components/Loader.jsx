
const Loader = ({ className = "min-h-[50vh]", size = "w-12 h-12", inline = false }) => {
  if (inline) {
    return (
      <img
        src="/assets/loader.png"
        className={`${size} animate-spin [animation-duration:2s] inline-block shrink-0 ${className !== "min-h-[50vh]" ? className : ""}`}
        alt="Loading..."
      />
    );
  }

  return (
    <div className={`flex w-full items-center justify-center ${className}`}>
      <img
        src="/assets/loader.png"
        className={`${size} animate-spin [animation-duration:2s] object-contain`}
        alt="Loading..."
      />
    </div>
  );
};

export default Loader;
