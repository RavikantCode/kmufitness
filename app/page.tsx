"use client";

import { useState } from "react";
import { Nav } from "@/components/Nav";
import { MobileMenu } from "@/components/MobileMenu";
import { Hero } from "@/components/Hero";
import { Intensity } from "@/components/Intensity";
import { Programs } from "@/components/Programs";
import { RibbonSignature } from "@/components/RibbonSignature";
import { JoinCTA } from "@/components/JoinCTA";
import { Footer } from "@/components/Footer";
import { DelayedContactPanel } from "@/components/DelayedContactPanel";
import { CustomCursor } from "@/components/CustomCursor";

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <Nav onMenu={() => setMenuOpen(true)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main>
        <Hero />
        <Intensity />
        <Programs />
        <RibbonSignature />

        <JoinCTA />
      </main>

      <Footer />
      <DelayedContactPanel />
      <CustomCursor />
    </>
  );
}
