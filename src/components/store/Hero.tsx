"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";

const desktopImages = [
  "/assets/hero-desktop-1.jpg",
  "/assets/hero-desktop-2.jpg",
  "/assets/hero-desktop-3.jpg",
];

const mobileImages = [
  "/assets/hero-mobile-1.jpg",
  "/assets/hero-mobile-2.jpg",
  "/assets/hero-mobile-3.jpg",
];

export default function Hero() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % desktopImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
      {/* Background slider */}
      <div className="absolute inset-0">
        {desktopImages.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={`Artisean Hero ${i + 1}`}
            fill
            className={`object-cover hidden md:block transition-opacity duration-1000 ${
              i === current ? "opacity-100" : "opacity-0"
            }`}
            priority={i === 0}
          />
        ))}
        {mobileImages.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={`Artisean Hero ${i + 1}`}
            fill
            className={`object-cover md:hidden transition-opacity duration-1000 ${
              i === current ? "opacity-100" : "opacity-0"
            }`}
            priority={i === 0}
          />
        ))}
        <div className="absolute inset-0 bg-linear-to-b from-black/20 via-black/40 to-black/70" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-2xl mx-auto animate-fade-in-up">
        <div className="mb-6">
          <Image
            src="/assets/logo-header.png"
            alt="Artisean"
            width={120}
            height={120}
            className="mx-auto drop-shadow-lg"
          />
        </div>

        <h1
          className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-wide mb-4"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Arte em cada detalhe,
          <br />
          brilho em cada peça.
        </h1>

        <p className="text-white/85 text-base md:text-lg font-light tracking-wide mb-8">
          Joias artesanais feitas com amor e exclusividade
        </p>

        <Link
          href="#produtos"
          className="inline-flex items-center gap-2 bg-white/95 backdrop-blur-sm text-wine-deep
            px-8 py-4 rounded-full text-sm font-semibold uppercase tracking-widest
            hover:bg-white hover:scale-105 transition-all duration-300
            shadow-[0_4px_20px_rgba(59,15,15,0.15)] hover:shadow-[0_8px_30px_rgba(59,15,15,0.2)]"
        >
          <Sparkles size={16} />
          Explorar Coleção
        </Link>

        {/* Slider dots */}
        <div className="flex gap-2 mt-8 justify-center">
          {desktopImages.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === current ? "bg-white w-6" : "bg-white/40 hover:bg-white/60"
              }`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
