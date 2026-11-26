
import { useRef, useState, useEffect } from "react";

function App() {
  const fileInputRef = useRef(null);
  const [files, setFiles] = useState([]);

  useEffect(() => {
    return () => {
      files.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [files]);

  const handleFiles = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    const remaining = 20 - files.length;

    const validFiles = selectedFiles.filter((file) =>
      ["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    const newFiles = validFiles.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setFiles((current) => [...current, ...newFiles]);
    event.target.value = "";
  };

  const removeFile = (index) => {
    setFiles((current) => {
      URL.revokeObjectURL(current[index].preview);
      return current.filter((_, i) => i !== index);
    });
  };

  const openUploader = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-[#faf8f3] text-[#29251f]">

      {/* Navigation */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="#" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d98255] text-xl text-white">
            S
          </div>
          <span className="text-xl font-semibold tracking-tight">
            SnapStory<span className="text-[#d98255]">.</span>
          </span>
        </a>

        <div className="hidden items-center gap-9 text-sm text-[#777168] md:flex">
          <a href="#features" className="transition hover:text-[#d98255]">
            Features
          </a>
          <a href="#how-it-works" className="transition hover:text-[#d98255]">
            How it works
          </a>
          <a href="#about" className="transition hover:text-[#d98255]">
            About
          </a>
        </div>

        <button
          onClick={() => document.getElementById("create")?.scrollIntoView({ behavior: "smooth" })}
          className="rounded-full bg-[#29251f] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#d98255]"
        >
          Get started ↗
        </button>
      </nav>

      {/* Hero */}
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:px-10 lg:py-24">

          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#ead9c9] bg-[#f5ede3] px-4 py-2 text-xs font-medium tracking-wide text-[#a86643]">
              <span>✦</span>
              YOUR AI CREATIVE DIRECTOR
            </div>

            <h1 className="max-w-xl text-5xl font-semibold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
              Your photos.
              <br />
              Your story.
              <br />
              <span className="font-serif italic font-normal text-[#d98255]">
                Beautifully told.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-[#777168] sm:text-lg">
              Turn your random camera roll into stunning Instagram
              carousels. Let AI curate, create, and design your next
              visual story.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <button
                onClick={() => document.getElementById("create")?.scrollIntoView({ behavior: "smooth" })}
                className="rounded-full bg-[#d98255] px-8 py-4 text-sm font-semibold text-white shadow-lg shadow-orange-900/10 transition hover:-translate-y-1 hover:bg-[#c76e43]"
              >
                Create your story <span className="ml-2">↗</span>
              </button>

              <a
                href="#how-it-works"
                className="rounded-full border border-[#ded8ce] px-8 py-4 text-sm font-medium transition hover:bg-white"
              >
                See how it works
              </a>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-5 text-xs text-[#898176]">
              <span>✦ AI-powered curation</span>
              <span>✦ Creative storytelling</span>
              <span>✦ Easy export</span>
            </div>
          </div>

          {/* Visual Preview */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -right-3 top-4 h-64 w-64 rounded-full bg-[#edc5a5]/30 blur-3xl" />

            <div className="relative grid grid-cols-2 gap-4">

              <div className="mt-12 rotate-[-4deg] overflow-hidden rounded-2xl bg-white p-3 shadow-xl">
                <div className="flex h-64 items-center justify-center rounded-xl bg-gradient-to-br from-[#c7a58b] via-[#e5c5a5] to-[#8b765d]">
                  <div className="text-center text-white">
                    <div className="text-5xl">☀</div>
                    <p className="mt-3 text-xs uppercase tracking-[0.3em]">
                      Little moments
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs font-medium tracking-wide">
                  SLIDE 01 · THE BEGINNING
                </p>
              </div>

              <div className="space-y-4">
                <div className="rotate-[4deg] overflow-hidden rounded-2xl bg-white p-3 shadow-xl">
                  <div className="flex h-48 items-center justify-center rounded-xl bg-gradient-to-br from-[#d7a17d] via-[#a66f54] to-[#61483b]">
                    <span className="text-5xl">✿</span>
                  </div>
                  <p className="mt-3 text-xs font-medium tracking-wide">
                    SLIDE 02 · THE DETAILS
                  </p>
                </div>

                <div className="rotate-[-2deg] rounded-2xl bg-[#29251f] p-6 text-white shadow-xl">
                  <p className="text-xs uppercase tracking-[0.25em] text-[#e5ad8a]">
                    A little reminder
                  </p>
                  <p className="mt-4 font-serif text-3xl italic leading-tight">
                    Collect moments,
                    <br />
                    not things.
                  </p>
                  <p className="mt-6 text-xs text-white/50">
                    SLIDE 03 · THE TAKEAWAY
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-8 left-0 rounded-full border border-[#ead9c9] bg-white px-5 py-3 text-xs font-medium shadow-lg">
              ✦ Made with a little AI magic
            </div>
          </div>
        </section>

        {/* Upload Section */}
        <section className="mx-auto max-w-5xl px-6 py-20" id="create">
          <div className="rounded-3xl border border-[#eadfd2] bg-[#f4eee5] p-8 text-center sm:p-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
              ↑
            </div>

            <h2 className="mt-6 font-serif text-3xl sm:text-4xl">
              Your camera roll deserves a story.
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#777168]">
              Bring your favourite moments together. Upload your
              photographs and get ready to create something beautiful.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFiles}
              className="hidden"
            />

            <button
              onClick={openUploader}
              disabled={files.length >= 20}
              className="mt-8 rounded-full bg-[#d98255] px-8 py-4 text-sm font-semibold text-white transition hover:bg-[#c76e43] disabled:opacity-50"
            >
              Upload your photos ↗
            </button>

            <p className="mt-4 text-xs text-[#898176]">
              JPG, PNG or WebP · Up to 20 photos
            </p>

            {/* Photo Preview Gallery */}
            {files.length > 0 && (
              <div className="mt-8 rounded-2xl bg-white p-5 text-left">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#29251f]">
                    Your selected photos
                  </p>
                  <span className="text-xs text-[#898176]">
                    {files.length}/20 photos
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {files.map((item, index) => (
                    <div key={`${item.file.name}-${index}`} className="group relative">
                      <img
                        src={item.preview}
                        alt={item.file.name}
                        className="aspect-square w-full rounded-xl object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        aria-label={`Remove ${item.file.name}`}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#29251f]/80 text-lg text-white transition hover:bg-red-600"
                      >
                        ×
                      </button>

                      <p className="mt-2 truncate text-xs text-[#777168]">
                        {item.file.name}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-5 text-center text-xs text-[#898176]">
                  Photo upload interface ready. AI processing will be added
                  in a later development phase.
                </p>

                <div className="mt-6 text-center">
                  <button
                    onClick={() => alert("AI story creation will be added in the next development phase!")}
                    className="rounded-full bg-[#29251f] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#d98255]"
                  >
                    Create My Story ↗
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
              What makes us different
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              More than a carousel maker.
            </h2>
            <p className="mt-5 leading-7 text-[#777168]">
              Think of SnapStory as your personal creative director,
              helping every photograph find its place in the story.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: "⌕",
                title: "Smart curation",
                description: "Find the best photographs and leave repetitive images behind."
              },
              {
                icon: "✧",
                title: "AI storytelling",
                description: "Create engaging hooks, slide headlines, and captions."
              },
              {
                icon: "▧",
                title: "Dynamic layouts",
                description: "Give every slide its own visual personality and rhythm."
              },
              {
                icon: "◉",
                title: "Smart editing",
                description: "Create a consistent aesthetic across your photographs."
              }
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-[#eae3d9] bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="text-3xl text-[#d98255]">
                  {feature.icon}
                </div>
                <h3 className="mt-6 text-lg font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#777168]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="bg-[#eee7dc] px-6 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
                Simple by design
              </p>
              <h2 className="mt-4 font-serif text-4xl sm:text-5xl">
                From camera roll to carousel.
              </h2>
            </div>

            <div className="mt-14 grid gap-10 text-center md:grid-cols-3">
              {[
                ["01", "Upload", "Choose your favourite photographs."],
                ["02", "Create", "AI curates and plans your visual story."],
                ["03", "Export", "Review, customize, and download your carousel."]
              ].map(([number, title, description]) => (
                <div key={number}>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#d98255] font-serif text-xl text-white">
                    {number}
                  </div>
                  <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                  <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-[#777168]">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="px-6 py-20 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
            Your creative journey starts here
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl font-serif text-4xl leading-tight sm:text-5xl">
            Less time editing.
            <br />
            More time creating.
          </h2>
          <button
            onClick={() => document.getElementById("create")?.scrollIntoView({ behavior: "smooth" })}
            className="mt-8 rounded-full bg-[#29251f] px-8 py-4 text-sm font-semibold text-white transition hover:bg-[#d98255]"
          >
            Start creating ↗
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#eae3d9] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-[#898176] sm:flex-row">
          <p>
            © 2026 SnapStory AI. Made for the love of storytelling.
          </p>
          <p>Turn your moments into stories. ✦</p>
        </div>
      </footer>

    </div>
  );
}

export default App;
