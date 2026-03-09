import Link from "next/link";
import Image from "next/image";
import { Instagram, MessageCircle } from "lucide-react";

export default function Footer() {
  return (
    <footer id="contato" className="bg-wine-deep text-white/70">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Brand */}
          <div>
            <Image
              src="/assets/logo-header.png"
              alt="Artisean"
              width={80}
              height={70}
              className="object-contain mb-4 brightness-0 invert"
            />
            <p className="text-sm leading-relaxed text-white/60 max-w-xs">
              Joias artesanais com pérolas. Cada peça carrega a magia da
              exclusividade e a elegância em cada detalhe.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3
              className="text-sm font-semibold text-white uppercase tracking-wider mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Navegação
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-sm hover:text-copper-light transition-colors">
                  Início
                </Link>
              </li>
              <li>
                <Link href="/#produtos" className="text-sm hover:text-copper-light transition-colors">
                  Produtos
                </Link>
              </li>
              <li>
                <Link href="/#contato" className="text-sm hover:text-copper-light transition-colors">
                  Contato
                </Link>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3
              className="text-sm font-semibold text-white uppercase tracking-wider mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Redes Sociais
            </h3>
            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/artisean.yzk/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center
                  hover:bg-copper hover:border-copper transition-all duration-300 hover:-translate-y-1"
              >
                <Instagram size={18} />
              </a>
              <a
                href="https://wa.me/5585981407096"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center
                  hover:bg-whatsapp hover:border-whatsapp transition-all duration-300 hover:-translate-y-1"
              >
                <MessageCircle size={18} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-center text-xs text-white/30 tracking-wide">
          &copy; 2026 Artisean. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
