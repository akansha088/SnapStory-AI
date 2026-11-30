

import { supabase } from './supabase'
import Auth from './Auth'
import { useRef, useState, useEffect } from "react";
import { jsPDF } from "jspdf";

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [creditsRemaining, setCreditsRemaining] = useState(null);
  const [creditsLoading, setCreditsLoading] = useState(false);
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [replacingSlideId, setReplacingSlideId] = useState(null);

  const [files, setFiles] = useState([]);
  const [slides, setSlides] = useState([]);
  const [carouselTitle, setCarouselTitle] = useState("");
  const [carouselHook, setCarouselHook] = useState("");
  const [carouselCaption, setCarouselCaption] = useState("");
  const [carouselHashtags, setCarouselHashtags] = useState([]);
  const [carouselCta, setCarouselCta] = useState("");
  const [showEditor, setShowEditor] = useState(false);
  const [userPrompt, setUserPrompt] = useState("");
  const [isGenerated, setIsGenerated] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("AI Original");
  const [message, setMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [showCreditsInfo, setShowCreditsInfo] = useState(false);
  const [slideSize, setSlideSize] = useState("portrait");
  const [exportFormat, setExportFormat] = useState("png");
  const [isExporting, setIsExporting] = useState(false);
  const [selectedElementId, setSelectedElementId] = useState(null);

  // Check the current Supabase login session
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Session error:", error.message);
      }

      if (mounted) {
        setUser(data?.session?.user ?? null);
        setAuthLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load the signed-in user's available generations from Supabase
  useEffect(() => {
    if (!user) {
      setCreditsRemaining(null);
      return;
    }

    let active = true;

    const loadCredits = async () => {
      setCreditsLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("credits_remaining")
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (error) {
        console.error("Could not load credits:", error.message);
        setMessage("Unable to load your available generations.");
      } else {
        setCreditsRemaining(data.credits_remaining);
      }

      setCreditsLoading(false);
    };

    loadCredits();

    return () => {
      active = false;
    };
  }, [user]);

  const templates = [
    {
      name: "Minimal & Aesthetic",
      description: "Clean layouts and neutral colours.",
      color: "bg-[#e8ddcd]",
      accent: "bg-[#b99b7d]",
      icon: "✦",
    },
    {
      name: "Travel Diary",
      description: "Postcard-inspired travel memories.",
      color: "bg-[#d9e0d1]",
      accent: "bg-[#849879]",
      icon: "✈",
    },
    {
      name: "Photo Dump",
      description: "Fun and creative photo collages.",
      color: "bg-[#f1d8c5]",
      accent: "bg-[#d98255]",
      icon: "✿",
    },
    {
      name: "Editorial",
      description: "Magazine-style layouts and typography.",
      color: "bg-[#ded8d0]",
      accent: "bg-[#29251f]",
      icon: "Aa",
    },
    {
      name: "Business & Promotion",
      description: "Professional product and brand stories.",
      color: "bg-[#dce5e7]",
      accent: "bg-[#708d96]",
      icon: "◈",
    },
    {
      name: "Memories",
      description: "Warm and nostalgic designs.",
      color: "bg-[#ead7d1]",
      accent: "bg-[#bb8175]",
      icon: "♡",
    },
  ];

  const handleFiles = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    const remaining = 20 - files.length;

    const validFiles = selectedFiles.filter((file) =>
      ["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    const newFiles = validFiles.slice(0, remaining).map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }));

    setFiles((current) => [...current, ...newFiles]);

    if (selectedFiles.length > remaining) {
      setMessage(`You can upload only ${remaining} more photo(s).`);
    } else if (validFiles.length !== selectedFiles.length) {
      setMessage("Some files were skipped. Please select JPG, PNG or WebP images.");
    } else {
      setMessage("");
    }

    event.target.value = "";
  };

  const removeFile = (id) => {
    setFiles((current) => {
      const photo = current.find((item) => item.id === id);

      if (photo) {
        URL.revokeObjectURL(photo.preview);
      }

      return current.filter((item) => item.id !== id);
    });
    setSlides((current) => current.filter((item) => item.id !== id));

    setIsGenerated(false);
  };

  const openUploader = () => {
    fileInputRef.current?.click();
  };

  const scrollToUpload = () => {
    document.getElementById("create")?.scrollIntoView({
      behavior: "smooth",
    });
  };

 const generateCarousel = async () => {
  if (files.length === 0) {
    setMessage("Please upload photos first.");
    return;
  }

  if (!userPrompt.trim()) {
    setMessage("Please describe the carousel you want to create.");
    return;
  }

  setIsGenerating(true);
  setMessage("");
  setIsGenerated(false);

  try {
    const formData = new FormData();

    files.forEach((item) => {
      formData.append("files", item.file);
    });

    formData.append("prompt", userPrompt);

    const response = await fetch(
      "http://127.0.0.1:8000/api/analyze-photos",
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error("Backend request failed.");
    }

    const data = await response.json();

    console.log("Backend response:", data);

    // Use Gemini's selected photo order and AI-written slide content.
    const carousel = data.carousel_content;
    if (!carousel || !Array.isArray(carousel.slides) || carousel.slides.length === 0) {
      throw new Error("The AI response did not contain any carousel slides. Please try again.");
    }

    const generatedSlides = carousel.slides.map((aiSlide, index) => {
      const photoNumber = Number(aiSlide.photo_number);
      const photoIndex = Number.isInteger(photoNumber) && photoNumber > 0
        ? photoNumber - 1
        : index;
      const sourcePhoto = files[photoIndex];

      if (!sourcePhoto) {
        throw new Error(`The AI selected photo ${photoNumber}, but that photo was not found.`);
      }

      const heading = aiSlide.heading || `Slide ${String(index + 1).padStart(2, "0")}`;
      const caption = aiSlide.caption || "";
      const elements = [
        {
          id: crypto.randomUUID(),
          type: "text",
          text: heading,
          x: 8,
          y: 72,
          fontSize: 5.5,
          color: "#ffffff",
          align: "left",
        },
      ];

      if (caption) {
        elements.push({
          id: crypto.randomUUID(),
          type: "text",
          text: caption,
          x: 8,
          y: 82,
          fontSize: 2.5,
          color: "#ffffff",
          align: "left",
        });
      }

      return {
        ...sourcePhoto,
        heading,
        caption,
        purpose: aiSlide.purpose || "",
        elements,
      };
    });

    setSlides(generatedSlides);
    setCarouselTitle(carousel.carousel_title || "Your AI Carousel");
    setCarouselHook(carousel.hook || "");
    setCarouselCaption(carousel.instagram_caption || "");
    setCarouselHashtags(Array.isArray(carousel.hashtags) ? carousel.hashtags : []);
    setCarouselCta(carousel.final_slide_cta || "");
    setShowEditor(false);
    setSelectedTemplate("AI Original");
    setIsGenerated(true);

    setMessage(
      `Your AI carousel is ready with ${generatedSlides.length} selected slides!`
    );

  } catch (error) {
    console.error("Error:", error);
    setMessage(error.message || "Unable to generate your carousel. Please try again.");
  } finally {
    setIsGenerating(false);
  }
};

  const updateSlide = (id, field, value) => {
    setSlides((current) => current.map((slide) =>
      slide.id === id ? { ...slide, [field]: value } : slide
    ));
  };

  const updateSlideElement = (slideId, elementId, changes) => {
    setSlides((current) => current.map((slide) =>
      slide.id === slideId
        ? { ...slide, elements: (slide.elements || []).map((element) =>
            element.id === elementId ? { ...element, ...changes } : element
          ) }
        : slide
    ));
  };

  const addTextElement = (slideId) => {
    const element = {
      id: crypto.randomUUID(), type: "text", text: "Your text here",
      x: 8, y: 18, fontSize: 4, color: "#ffffff", align: "left",
    };
    setSlides((current) => current.map((slide) =>
      slide.id === slideId
        ? { ...slide, elements: [...(slide.elements || []), element] }
        : slide
    ));
    setSelectedElementId(element.id);
  };

  const addShapeElement = (slideId) => {
    const element = {
      id: crypto.randomUUID(), type: "shape", shape: "rectangle",
      x: 12, y: 28, width: 24, height: 9, color: "#d98255",
    };
    setSlides((current) => current.map((slide) =>
      slide.id === slideId
        ? { ...slide, elements: [...(slide.elements || []), element] }
        : slide
    ));
    setSelectedElementId(element.id);
  };

  const removeSlideElement = (slideId, elementId) => {
    setSlides((current) => current.map((slide) =>
      slide.id === slideId
        ? { ...slide, elements: (slide.elements || []).filter((element) => element.id !== elementId) }
        : slide
    ));
    setSelectedElementId(null);
  };

  const moveElement = (slideId, elementId, dx, dy) => {
    setSlides((current) => current.map((slide) =>
      slide.id === slideId
        ? { ...slide, elements: (slide.elements || []).map((element) =>
            element.id === elementId
              ? { ...element, x: Math.max(0, Math.min(85, element.x + dx)), y: Math.max(0, Math.min(85, element.y + dy)) }
              : element
          ) }
        : slide
    ));
  };

  const moveSlide = (index, direction) => {
    setSlides((current) => {
      const next = [...current];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= next.length) return current;
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const startReplacingPhoto = (slideId) => {
    setReplacingSlideId(slideId);
    replaceInputRef.current?.click();
  };

  const handleReplacePhoto = (event) => {
    const replacement = event.target.files?.[0];
    if (!replacement || !replacingSlideId) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(replacement.type)) {
      setMessage("Please choose a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }
    const newPreview = URL.createObjectURL(replacement);
    setSlides((current) => current.map((slide) =>
      slide.id === replacingSlideId
        ? { ...slide, file: replacement, preview: newPreview }
        : slide
    ));
    setFiles((current) => current.map((item) =>
      item.id === replacingSlideId
        ? { ...item, file: replacement, preview: newPreview }
        : item
    ));
    setReplacingSlideId(null);
    event.target.value = "";
    setMessage("Photo replaced in your carousel preview.");
  };

  const removeSlide = (slideId) => {
    setSlides((current) => {
      const slide = current.find((item) => item.id === slideId);
      if (slide?.preview) URL.revokeObjectURL(slide.preview);
      return current.filter((item) => item.id !== slideId);
    });
    setFiles((current) => current.filter((item) => item.id !== slideId));
  };

  const getSlideDimensions = () => {
    if (slideSize === "square") return { width: 1080, height: 1080 };
    if (slideSize === "landscape") return { width: 1080, height: 566 };
    return { width: 1080, height: 1350 };
  };

  const createSlideCanvas = async (slide) => {
    const { width, height } = getSlideDimensions();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) throw new Error("Could not prepare the slide for export.");

    const image = new Image();
    image.src = slide.preview;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(`Could not load ${slide.file?.name || "a slide photo"}.`));
    });

    // Fill the slide while keeping the photo's aspect ratio (cover crop).
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const offsetX = (width - drawWidth) / 2;
    const offsetY = (height - drawHeight) / 2;
    context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

    // Add a subtle dark gradient behind readable slide text.
    const gradient = context.createLinearGradient(0, height * 0.58, 0, height);
    gradient.addColorStop(0, "rgba(25, 22, 19, 0)");
    gradient.addColorStop(1, "rgba(25, 22, 19, 0.78)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    const elements = slide.elements || [
      { text: slide.heading, x: 8, y: 72, fontSize: 5.5, color: "#ffffff", align: "left" },
      { text: slide.caption, x: 8, y: 82, fontSize: 2.5, color: "#ffffff", align: "left" },
    ];

    elements.forEach((element) => {
      if (element.type === "shape") {
        context.fillStyle = element.color || "#d98255";
        context.fillRect(
          width * (Number(element.x || 0) / 100),
          height * (Number(element.y || 0) / 100),
          width * (Number(element.width || 20) / 100),
          height * (Number(element.height || 8) / 100)
        );
        return;
      }
      const fontSize = Math.max(18, Math.round(width * (Number(element.fontSize || 3) / 100)));
      context.font = `600 ${fontSize}px Arial, sans-serif`;
      context.fillStyle = element.color || "#ffffff";
      context.textAlign = element.align || "left";
      context.textBaseline = "top";
      const x = width * (Number(element.x ?? 8) / 100);
      const y = height * (Number(element.y ?? 72) / 100);
      const maxWidth = width * 0.84;
      const words = String(element.text || "").split(/\\s+/).filter(Boolean);
      const lines = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (context.measureText(candidate).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) lines.push(line);
      lines.slice(0, 5).forEach((textLine, lineIndex) => {
        context.fillText(textLine, x, y + lineIndex * fontSize * 1.2, maxWidth);
      });
    });

    context.fillStyle = "rgba(255,255,255,0.8)";
    context.font = `${Math.round(width * 0.018)}px Arial, sans-serif`;
    context.textAlign = "left";
    context.fillText(`SNAPSTORY  ·  ${String(slides.indexOf(slide) + 1).padStart(2, "0")}`, Math.round(width * 0.075), height - Math.round(height * 0.035));

    return canvas;
  };

  const canvasToBlob = (canvas, mimeType, quality = 0.95) =>
    new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The browser could not create the download file."));
      }, mimeType, quality);
    });

  const saveBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const exportCarousel = async () => {
    if (!slides.length) {
      setMessage("Generate a carousel before downloading.");
      return;
    }

    setIsExporting(true);
    setMessage("");

    try {
      const canvases = [];
      for (const slide of slides) {
        canvases.push(await createSlideCanvas(slide));
      }

      if (exportFormat === "pdf") {
        const { width, height } = getSlideDimensions();
        const pdf = new jsPDF({
          orientation: width >= height ? "landscape" : "portrait",
          unit: "px",
          format: [width, height],
          compress: true,
        });

        for (let index = 0; index < canvases.length; index += 1) {
          if (index > 0) pdf.addPage([width, height], width >= height ? "landscape" : "portrait");
          const imageData = canvases[index].toDataURL("image/jpeg", 0.95);
          pdf.addImage(imageData, "JPEG", 0, 0, width, height, undefined, "FAST");
        }

        pdf.save("snapstory-carousel.pdf");
      } else {
        const mimeType = exportFormat === "jpg" ? "image/jpeg" : "image/png";
        const extension = exportFormat === "jpg" ? "jpg" : "png";

        // Each carousel slide is downloaded as an individual image file.
        for (let index = 0; index < canvases.length; index += 1) {
          const blob = await canvasToBlob(canvases[index], mimeType, 0.94);
          saveBlob(blob, `snapstory-slide-${String(index + 1).padStart(2, "0")}.${extension}`);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      }

      // Credit deduction is intentionally not done in the browser.
      // It must be connected to a secure server-side Supabase operation.
      setMessage(
        exportFormat === "pdf"
          ? "Your PDF carousel has been exported. Credit deduction will be enabled after secure server-side verification is connected."
          : `Your ${exportFormat.toUpperCase()} slides have been exported. If your browser asks, allow multiple downloads. Credit deduction will be enabled after secure server-side verification is connected.`
      );
    } catch (error) {
      console.error("Carousel export error:", error);
      setMessage(error.message || "Could not export the carousel. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    // Ask visitors to sign in only when they request a download.
    if (!user) {
      setShowAuthPrompt(true);
      return;
    }

    if (creditsLoading || creditsRemaining === null) {
      setMessage("Please wait while we check your available credits.");
      return;
    }

    if (creditsRemaining <= 0) {
      setShowCreditsInfo(true);
      setMessage("You have used all your available credits. Check the credits information for upcoming plans.");
      return;
    }

    exportCarousel();
  };

    if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f3]">
        <p className="text-[#d98255]">Loading SnapStory AI...</p>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen bg-[#faf8f3] text-[#29251f]">

      {showCreditsInfo && user && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#faf8f3] p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c27a50]">Your account</p>
                <h2 className="mt-2 font-serif text-3xl">Your credits</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreditsInfo(false)}
                aria-label="Close credits information"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl text-[#29251f]"
              >
                ×
              </button>
            </div>
            <div className="mt-6 rounded-2xl bg-[#f4eee5] p-5 text-center">
              <p className="text-sm text-[#777168]">Available credits</p>
              <p className="mt-1 font-serif text-4xl text-[#a86643]">
                {creditsLoading ? "…" : creditsRemaining ?? "—"}
              </p>
            </div>
            <div className="mt-6 space-y-3 text-sm leading-6 text-[#625b52]">
              <p><strong>How credits work</strong></p>
              <p>• Your account starts with 5 free credits.</p>
              <p>• 1 credit is used each time you successfully download a carousel.</p>
              <p>• Uploading photos, generating a preview, and trying different styles do not use credits.</p>
              <p>• If a download fails, it should not use a credit.</p>
              <p className="text-xs text-[#898176]">Paid credit packs and subscriptions will be available in a future update.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreditsInfo(false)}
              className="mt-7 w-full rounded-full bg-[#29251f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#d98255]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {showAuthPrompt && !user && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4">
          <div className="relative mx-auto min-h-full max-w-md">
            <button
              type="button"
              onClick={() => setShowAuthPrompt(false)}
              aria-label="Close login"
              className="absolute right-3 top-3 z-[60] flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl text-[#29251f] shadow"
            >
              ×
            </button>
            <Auth onLogin={(loggedInUser) => {
              setUser(loggedInUser);
              setShowAuthPrompt(false);
            }} />
          </div>
        </div>
      )}

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#eadfd2]/80 bg-[#faf8f3]/90 backdrop-blur-xl">
        <nav className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex shrink-0 items-center gap-2.5" aria-label="SnapStory AI home">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-[#29251f] text-white shadow-md shadow-[#29251f]/15">
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#faf8f3] bg-[#d98255]" />
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <rect x="4" y="5" width="13" height="15" rx="2.5" />
                <path d="M8 3.5h10a2 2 0 0 1 2 2v11M7.5 15l3-3 2.2 2 2.3-2.5 2 2.5" />
                <circle cx="9" cy="9" r="1" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-[17px] font-bold tracking-tight text-[#29251f] sm:text-lg">SnapStory<span className="text-[#d98255]"> AI</span></span>
              <span className="hidden text-[9px] font-semibold uppercase tracking-[0.2em] text-[#898176] sm:block">Your story, beautifully told</span>
            </span>
          </a>

          <div className="hidden items-center gap-7 rounded-full border border-[#eadfd2] bg-white/75 px-7 py-3 text-[13px] font-medium text-[#625b52] shadow-sm md:flex">
            <a href="#features" className="transition hover:text-[#d98255]">Benefits</a>
            <a href="#how-it-works" className="transition hover:text-[#d98255]">How it works</a>
            <a href="#formats" className="transition hover:text-[#d98255]">Formats</a>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {user && (
              <button type="button" onClick={() => setShowCreditsInfo(true)} className="rounded-full border border-[#eadfd2] bg-white px-3 py-2 text-xs font-bold text-[#a86643] shadow-sm transition hover:border-[#d98255] sm:px-4 sm:py-2.5" aria-label="View credits information">
                Credits <span className="ml-1 text-[#29251f]">{creditsLoading ? "…" : creditsRemaining ?? "—"}</span>
              </button>
            )}
            <button onClick={scrollToUpload} className="rounded-full bg-[#d98255] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#d98255]/20 transition hover:-translate-y-0.5 hover:bg-[#c76e43] sm:px-5 sm:text-sm">
              Get started <span className="ml-1">↗</span>
            </button>
            {user ? (
              <button onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) setMessage(error.message); }} className="rounded-full border border-[#ded8ce] px-3 py-2.5 text-xs font-semibold text-[#625b52] transition hover:bg-white sm:px-4 sm:text-sm">
                Log out
              </button>
            ) : (
              <button onClick={() => setShowAuthPrompt(true)} className="rounded-full border border-[#ded8ce] bg-white/70 px-3 py-2.5 text-xs font-semibold text-[#29251f] transition hover:border-[#d98255] hover:text-[#c76e43] sm:px-4 sm:text-sm">
                Sign in
              </button>
            )}
          </div>
        </nav>
      </header>

      <main>

        {/* Hero */}
        <section className="mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">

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
                onClick={scrollToUpload}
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

          {/* Hero Visual */}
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
        <section className="mx-auto w-full max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8" id="create">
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

            <input
              ref={replaceInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReplacePhoto}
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

            {message && (
              <p className="mt-4 text-sm text-[#a86643]">{message}</p>
            )}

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
                  {files.map((item) => (
                    <div key={item.id} className="group relative">
                      <img
                        src={item.preview}
                        alt={item.file.name}
                        className="aspect-square w-full rounded-xl object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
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
                  Your photos are ready for your creative direction.
                </p>

              </div>
            )}
          </div>
        </section>

        {/* AI Prompt Section */}
        {files.length > 0 && (
          <section className="mx-auto w-full max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8" id="ai-creation">
            <div className="rounded-3xl border border-[#eadfd2] bg-white p-8 sm:p-12">

              <div className="text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
                  Your creative director
                </p>

                <h2 className="mt-4 font-serif text-4xl">
                  Tell us your vision.
                </h2>

                <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#777168]">
                  Describe how you want your Instagram carousel to look.
                  Our AI will use your photos and instructions to create
                  your visual story.
                </p>
              </div>

              <div className="mt-8">
                <label className="mb-3 block text-sm font-semibold">
                  Describe your carousel
                </label>

                <textarea
                  value={userPrompt}
                  onChange={(event) => {
                    setUserPrompt(event.target.value);
                    setIsGenerated(false);
                    setMessage("");
                  }}
                  rows={5}
                  placeholder="Example: Create an aesthetic travel carousel with warm colours, minimal text, beautiful layouts and a storytelling feel..."
                  className="w-full resize-y rounded-2xl border border-[#e4d6c8] bg-[#faf8f3] p-5 text-sm leading-7 outline-none transition focus:border-[#d98255]"
                />

                <p className="mt-2 text-xs text-[#898176]">
                  Describe your mood, colours, layout, captions and style.
                </p>
              </div>

              {/* Prompt Suggestions */}
              <div className="mt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#898176]">
                  Need some inspiration?
                </p>

                <div className="flex flex-wrap gap-2">
                  {[
                    "Aesthetic photo dump",
                    "Travel diary",
                    "Minimal and elegant",
                    "Fun and colourful",
                    "Professional brand story",
                  ].map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => {
                        setUserPrompt(
                          `Create a ${idea.toLowerCase()} carousel using my uploaded photos.`
                        );
                        setIsGenerated(false);
                        setMessage("");
                      }}
                      className="rounded-full border border-[#e4d6c8] bg-[#faf8f3] px-4 py-2 text-xs text-[#777168] transition hover:border-[#d98255] hover:text-[#d98255]"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <div className="mt-8 text-center">
               <button
                  type="button"
                  disabled={!userPrompt.trim() || isGenerating}
                  onClick={generateCarousel}
                  className="rounded-full bg-[#d98255] px-9 py-4 text-sm font-semibold text-white transition hover:bg-[#c76e43] disabled:cursor-not-allowed disabled:opacity-40"
              >
                  {isGenerating ? "Sending Photos..." : "✦ Generate My Carousel"}
               </button>

                <p className="mt-3 text-xs text-[#898176]">
                  Your photos and creative instructions will guide the design.
                </p>
              </div>

              {/* Standard Instagram carousel dimensions */}
              <div className="mt-8 rounded-2xl border border-[#eadfd2] bg-[#faf8f3] p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#29251f]">Carousel slide size</p>
                    <p className="mt-1 text-xs leading-5 text-[#898176]">Choose a common Instagram-friendly format for your preview.</p>
                  </div>
                  <select value={slideSize} onChange={(e) => setSlideSize(e.target.value)} className="rounded-xl border border-[#e4d6c8] bg-white px-4 py-3 text-sm text-[#29251f] outline-none focus:border-[#d98255]">
                    <option value="portrait">Portrait · 1080 × 1350 (4:5)</option>
                    <option value="square">Square · 1080 × 1080 (1:1)</option>
                    <option value="landscape">Landscape · 1080 × 566 (1.91:1)</option>
                  </select>
                </div>
              </div>

              {/* Carousel Preview */}
              {isGenerated && (
                <div className="mt-10 rounded-2xl border border-[#eadfd2] bg-[#f4eee5] p-6 sm:p-8">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="text-center sm:text-left">
                      <div className="text-3xl">✦</div>
                      <h3 className="mt-3 font-serif text-2xl sm:text-3xl">
                        {carouselTitle || "Your carousel preview"}
                      </h3>
                      {carouselHook && (
                        <p className="mt-2 max-w-xl font-serif text-lg italic text-[#a86643]">
                          {carouselHook}
                        </p>
                      )}
                      <p className="mt-2 max-w-xl text-sm leading-7 text-[#777168]">
                        Click Edit, then click any text directly on a slide to change it. Add, move, or delete text on the image.
                      </p>
                      <p className="mt-3 text-xs text-[#898176]">
                        {slides.length} slides · {slideSize === "portrait" ? "1080 × 1350" : slideSize === "square" ? "1080 × 1080" : "1080 × 566"} · {selectedTemplate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEditor((current) => !current)}
                      className="shrink-0 self-center rounded-full border border-[#29251f] bg-white px-5 py-2.5 text-sm font-semibold text-[#29251f] transition hover:bg-[#29251f] hover:text-white sm:self-start"
                    >
                      {showEditor ? "Done editing ✓" : "Edit carousel ✎"}
                    </button>
                  </div>

                  <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {slides.map((item, index) => (
                      <div key={item.id} className="overflow-hidden rounded-xl bg-white p-2 shadow-sm">
                        <div className={`${slideSize === "portrait" ? "aspect-[4/5]" : slideSize === "square" ? "aspect-square" : "aspect-[1.91/1]"} relative w-full overflow-hidden rounded-lg bg-[#29251f]`}>
                          <img src={item.preview} alt={`Carousel slide ${index + 1}`} className="absolute inset-0 h-full w-full object-cover" />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                          {(item.elements || []).map((element) => element.type === "shape" ? (
                            <div
                              key={element.id}
                              onClick={() => showEditor && setSelectedElementId(element.id)}
                              className={`absolute z-10 ${showEditor ? "cursor-pointer hover:outline hover:outline-2 hover:outline-white" : "pointer-events-none"}`}
                              style={{ left: `${element.x}%`, top: `${element.y}%`, width: `${element.width}%`, height: `${element.height}%`, backgroundColor: element.color, borderRadius: "8px" }}
                            />
                          ) : (
                            <div
                              key={element.id}
                              contentEditable={showEditor}
                              suppressContentEditableWarning
                              spellCheck={false}
                              onClick={() => showEditor && setSelectedElementId(element.id)}
                              onBlur={(event) => updateSlideElement(item.id, element.id, { text: event.currentTarget.textContent || "" })}
                              className={`absolute z-10 min-w-[24px] max-w-[84%] whitespace-pre-wrap break-words rounded-sm outline-none ${showEditor ? "cursor-text hover:outline hover:outline-1 hover:outline-dashed hover:outline-white focus:outline focus:outline-2 focus:outline-[#f4b183]" : "pointer-events-none"}`}
                              style={{ left: `${element.x}%`, top: `${element.y}%`, color: element.color || "#ffffff", fontSize: `${Number(element.fontSize || 3) * 0.32}rem`, textAlign: element.align || "left", fontWeight: 600, lineHeight: 1.2 }}
                            >{element.text}</div>
                          ))}
                          {showEditor && selectedElementId && (item.elements || []).some((element) => element.id === selectedElementId) && (
                            <div className="absolute bottom-2 left-2 right-2 z-20 flex flex-wrap items-center justify-center gap-1 rounded-xl bg-[#29251f]/90 p-2 text-white shadow-lg">
                              <span className="px-1 text-[10px]">Move</span>
                              <button type="button" onClick={() => moveElement(item.id, selectedElementId, -2, 0)} className="rounded bg-white/15 px-2 py-1 text-xs">←</button>
                              <button type="button" onClick={() => moveElement(item.id, selectedElementId, 2, 0)} className="rounded bg-white/15 px-2 py-1 text-xs">→</button>
                              <button type="button" onClick={() => moveElement(item.id, selectedElementId, 0, -3)} className="rounded bg-white/15 px-2 py-1 text-xs">↑</button>
                              <button type="button" onClick={() => moveElement(item.id, selectedElementId, 0, 3)} className="rounded bg-white/15 px-2 py-1 text-xs">↓</button>
                              <button type="button" onClick={() => removeSlideElement(item.id, selectedElementId)} className="rounded bg-red-500 px-2 py-1 text-xs">Delete</button>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between px-2 py-3">
                          <span className="text-xs font-semibold text-[#29251f]">SLIDE {String(index + 1).padStart(2, "0")}</span>
                          <span className="text-xs text-[#898176]">{index + 1} / {slides.length}</span>
                        </div>
                        {showEditor && (
                          <div className="flex flex-wrap gap-2 px-2 pb-2">
                            <button type="button" onClick={() => addTextElement(item.id)} className="rounded-full border border-[#e4d6c8] px-3 py-1.5 text-xs font-semibold hover:border-[#d98255]">＋ Add text</button>
                            <button type="button" onClick={() => addShapeElement(item.id)} className="rounded-full border border-[#e4d6c8] px-3 py-1.5 text-xs font-semibold hover:border-[#d98255]">＋ Add shape</button>
                            <button type="button" onClick={() => moveSlide(index, -1)} disabled={index === 0} className="rounded-full border border-[#e4d6c8] px-3 py-1.5 text-xs disabled:opacity-30">Move slide ↑</button>
                            <button type="button" onClick={() => moveSlide(index, 1)} disabled={index === slides.length - 1} className="rounded-full border border-[#e4d6c8] px-3 py-1.5 text-xs disabled:opacity-30">Move slide ↓</button>
                            <button type="button" onClick={() => startReplacingPhoto(item.id)} className="rounded-full border border-[#d9c7b5] px-3 py-1.5 text-xs">Replace photo</button>
                            <button type="button" onClick={() => removeSlide(item.id)} className="rounded-full border border-[#ead0c9] px-3 py-1.5 text-xs text-[#a45e4d]">Remove slide</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {(carouselCaption || carouselHashtags.length > 0 || carouselCta) && (
                    <div className="mt-6 rounded-2xl border border-[#eadfd2] bg-white p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c27a50]">
                        AI-generated Instagram copy
                      </p>
                      {carouselCta && (
                        <p className="mt-3 text-sm font-semibold text-[#29251f]">
                          Final slide CTA: {carouselCta}
                        </p>
                      )}
                      {carouselCaption && (
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#625b52]">
                          {carouselCaption}
                        </p>
                      )}
                      {carouselHashtags.length > 0 && (
                        <p className="mt-3 text-sm leading-6 text-[#a86643]">
                          {carouselHashtags.map((tag) => String(tag).startsWith("#") ? tag : `#${tag}`).join(" ")}
                        </p>
                      )}
                    </div>
                  )}

                  {showEditor && (
                    <div className="mt-5 rounded-xl border border-dashed border-[#d9c7b5] bg-white/70 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-[#29251f]">Premium editing tools 🔒</p>
                          <p className="mt-1 text-xs text-[#777168]">Unlock advanced design options with a paid plan.</p>
                        </div>
                        <span className="w-fit rounded-full bg-[#f4e7dc] px-3 py-1.5 text-xs font-bold text-[#a86643]">PREMIUM</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {["Premium fonts", "Advanced colours & effects", "AI caption rewrite", "AI slide redesign"].map((feature) => (
                          <button key={feature} type="button" onClick={() => setMessage(`${feature} is a premium feature. Subscription checkout will be connected later.`)} className="rounded-full border border-[#eadfd2] bg-white px-3 py-2 text-xs text-[#625b52] transition hover:border-[#d98255]">
                            🔒 {feature}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-8 flex flex-col items-center gap-4">
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                      <label htmlFor="export-format" className="text-sm font-semibold text-[#625b52]">
                        Export format
                      </label>
                      <select
                        id="export-format"
                        value={exportFormat}
                        onChange={(event) => setExportFormat(event.target.value)}
                        className="rounded-xl border border-[#e4d6c8] bg-white px-4 py-2.5 text-sm text-[#29251f] outline-none focus:border-[#d98255]"
                      >
                        <option value="png">PNG · Individual slides</option>
                        <option value="jpg">JPG · Individual slides</option>
                        <option value="pdf">PDF · All slides in one file</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isExporting || slides.length === 0}
                      className="rounded-full bg-[#29251f] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#d98255] disabled:cursor-wait disabled:opacity-60"
                    >
                      {isExporting ? "Preparing download..." : "Download Carousel ↓"}
                    </button>
                    <p className="max-w-xl text-center text-xs leading-5 text-[#898176]">
                      PNG and JPG download each slide separately. PDF combines all slides into one file.
                    </p>
                    {!user && (
                      <p className="mt-1 text-xs text-[#898176]">
                        Sign in or create a free account when you're ready to download.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Alternative Templates */}
              {isGenerated && (
                <div className="mt-12">

                  <div className="text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c27a50]">
                      Explore more styles
                    </p>

                    <h3 className="mt-3 font-serif text-3xl">
                      Want a different look?
                    </h3>

                    <p className="mt-3 text-sm text-[#777168]">
                      Try another design using the same uploaded photos.
                    </p>
                  </div>

                  <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    {templates.map((template) => (
                      <button
                        key={template.name}
                        type="button"
                        onClick={() => setSelectedTemplate(template.name)}
                        className={`overflow-hidden rounded-2xl border-2 bg-white text-left transition hover:-translate-y-1 hover:shadow-lg ${
                          selectedTemplate === template.name
                            ? "border-[#d98255] shadow-md"
                            : "border-[#eae3d9]"
                        }`}
                      >
                        <div className={`${template.color} p-5`}>
                          <div className="mx-auto flex aspect-[4/3] max-w-[220px] flex-col justify-between rounded-xl bg-white p-4 shadow-md">

                            <div className="flex items-center justify-between text-xs text-[#777168]">
                              <span>SNAPSTORY</span>
                              <span>01 / 05</span>
                            </div>

                            <div className={`${template.accent} flex h-24 items-center justify-center rounded-lg text-4xl text-white`}>
                              {template.icon}
                            </div>

                            <div>
                              <div className="h-2 w-3/4 rounded bg-[#d8d0c6]" />
                              <div className="mt-2 h-2 w-1/2 rounded bg-[#e8e2d9]" />
                            </div>

                          </div>
                        </div>

                        <div className="p-5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold">
                              {template.name}
                            </h4>

                            {selectedTemplate === template.name && (
                              <span className="text-xs font-semibold text-[#d98255]">
                                ✓ Selected
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-xs text-[#777168]">
                            {template.description}
                          </p>
                        </div>
                      </button>
                    ))}

                  </div>

                  <div className="mt-8 text-center">
                    <p className="mb-4 text-sm text-[#777168]">
                      Selected design: <strong>{selectedTemplate}</strong>
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setMessage(
                          `${selectedTemplate} selected. Template application will be connected in the next development phase.`
                        )
                      }
                      className="rounded-full bg-[#29251f] px-9 py-4 text-sm font-semibold text-white transition hover:bg-[#d98255]"
                    >
                      Use This Design ↗
                    </button>

                    {message && (
                      <p className="mt-4 text-sm text-[#a86643]">
                        {message}
                      </p>
                    )}
                  </div>

                </div>
              )}

            </div>
          </section>
        )}

        {/* Features */}
        <section id="features" className="mx-auto w-full max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
              What makes us different
            </p>

            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Make every swipe count.
            </h2>

            <p className="mt-5 leading-7 text-[#777168]">
              Turn scattered photos into clear, engaging stories. SnapStory AI is designed to make content creation easier, help your posts feel more intentional, and give your audience a reason to keep swiping.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                icon: "⌕",
                title: "Save time creating",
                description: "Spend less time sorting photos and planning slides. Bring your ideas together in one simple workflow.",
              },
              {
                icon: "✧",
                title: "Keep people swiping",
                description: "Use hooks, clear slide headlines, and a story flow that encourages people to explore the full carousel.",
              },
              {
                icon: "▧",
                title: "Encourage saves and shares",
                description: "Create useful, relatable, or memorable posts that people may want to save or share with others.",
              },
              {
                icon: "◉",
                title: "Build a recognisable style",
                description: "Keep colours, layouts, and visual tone consistent across personal or business content.",
              },
              {
                icon: "↗",
                title: "Support your growth",
                description: "Present tips, products, experiences, and ideas in a format made for discovery and interaction. Results depend on your content and audience.",
              },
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

        {/* How It Works */}
        <section id="how-it-works" className="bg-[#eee7dc] px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
                Simple by design
              </p>

              <h2 className="mt-4 font-serif text-4xl sm:text-5xl">
                Three simple steps. One better story.
              </h2>
            </div>

            <div className="mt-14 grid gap-10 text-center md:grid-cols-3">
              {[
                ["01", "Upload", "Choose your favourite photographs."],
                ["02", "Describe", "Tell AI how you want your story to look."],
                ["03", "Create", "Review, customize, and download your carousel."],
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

        {/* Export formats */}
        <section id="formats" className="mx-auto w-full max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-3xl border border-[#eadfd2] bg-white p-7 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">Ready to share</p>
              <h2 className="mt-4 font-serif text-3xl sm:text-4xl">Export in the format you need.</h2>
              <p className="mt-4 text-sm leading-7 text-[#777168]">Export your finished slides as individual images or one PDF file.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["PNG", "High-quality slides", "Best when you want crisp text and graphics."],
                ["JPG", "Smaller image files", "Convenient for sharing and uploading."],
                ["PDF", "All slides together", "Useful for reviewing or keeping a document copy."],
              ].map(([format, title, description]) => (
                <div key={format} className="rounded-2xl bg-[#faf8f3] p-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f1dfd1] text-sm font-black text-[#a86643]">{format}</div>
                  <h3 className="mt-4 text-sm font-bold">{title}</h3>
                  <p className="mt-2 text-xs leading-6 text-[#777168]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="px-4 py-16 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c27a50]">
            Your creative journey starts here
          </p>

          <h2 className="mx-auto mt-5 max-w-2xl font-serif text-4xl leading-tight sm:text-5xl">
            Less time editing.
            <br />
            More time creating.
          </h2>

          <button
            onClick={scrollToUpload}
            className="mt-8 rounded-full bg-[#29251f] px-8 py-4 text-sm font-semibold text-white transition hover:bg-[#d98255]"
          >
            Start creating ↗
          </button>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#eae3d9] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 text-xs text-[#898176] sm:flex-row">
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
