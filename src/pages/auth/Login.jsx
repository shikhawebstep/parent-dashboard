import Login from "../../components/auth/Login";

const LoginPage = () => {
  return (
    <div className="w-full min-h-screen bg-white flex flex-col lg:flex-row overflow-x-hidden">
      {/* LEFT SECTION (HERO ON DESKTOP & TABLET) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#042C89] flex-col justify-between p-8 xl:p-14 overflow-hidden select-none min-h-screen">
        {/* Background textured animal-spot pattern */}
        <img
          src="/Samba-connect-images/bg-samba-pattern-navy-optimized.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
        />

        {/* Cyan curved shape swooping upwards */}
        <img
          src="/Samba-connect-images/bg-shape-cyan-curve.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Brand & Content */}
        <div className="relative z-10 max-w-lg">
          <img
            src="/Samba-connect-images/samba-connect-logo.png"
            alt="Samba Connect"
            className="w-44 mb-8 object-contain"
          />

          <span className="text-xs font-black tracking-widest text-[#FFDE14] uppercase block mb-3">
            SAMBA CONNECT
          </span>

          <h1 className="text-4xl xl:text-5xl font-poppins font-bold text-white leading-[1.15]">
            Bookings,
          </h1>
          <div className="relative inline-block mt-1 mb-8">
            <span className="text-4xl xl:text-5xl font-recline text-[#FFDE14] tracking-tight leading-[1.15] block">
              made simple.
            </span>
            <img
              src="/Samba-connect-images/swoosh-underline-white.png"
              alt=""
              className="w-full h-2.5 mt-1 object-contain"
            />
          </div>

          {/* Bullet points with green checkmarks */}
          <div className="space-y-4 text-white text-sm xl:text-base font-medium">
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Book classes, trials and holiday camps</span>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Follow your child&apos;s skills, video by video</span>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Earn points and rewards for your family</span>
            </div>
          </div>
        </div>

        {/* Kids Cutout Image anchored at bottom */}
        <div className="relative z-10 w-full flex justify-center mt-auto pt-6">
          <img
            src="/Samba-connect-images/photo-kids-soccer-training-cutout.png"
            alt="Kids soccer training"
            className="w-full max-w-[420px] xl:max-w-[460px] object-contain drop-shadow-2xl"
          />
        </div>
      </div>

      {/* MOBILE HEADER FOR SMALL SCREENS */}
      <div className="lg:hidden bg-[#042C89] px-6 py-8 relative overflow-hidden flex flex-col items-center text-center">
        <img
          src="/Samba-connect-images/bg-samba-pattern-navy-optimized.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col items-center">
          <img
            src="/Samba-connect-images/samba-connect-logo.png"
            alt="Samba Connect"
            className="w-36 mb-2 object-contain"
          />
          <p className="text-white text-xs font-semibold">Bookings, made simple.</p>
        </div>
      </div>

      {/* RIGHT SECTION: FORM */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-white min-h-screen">
        <div className="w-full max-w-[400px]">
          <Login />
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
