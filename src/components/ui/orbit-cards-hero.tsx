"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ORDER_LINK, SPACE_LINK } from "@/lib/siteLinks";
import type { HeroPanelsCopy } from "@/lib/i18n/types";
import { OrderCtaButton } from "@/components/ui/order-cta-button";
import { SlotWord } from "@/components/ui/slot-word";

/**
 * OrbitHero: the landing hero. A portrait sits inside a slowly turning ring of
 * curved panels, with two notes taped beside it and a die-cut badge above.
 *
 * The design is a fixed 1440 x 981 stage, scaled to the width of its section:
 * every position in the CSS is in that space. Below 900px the stage becomes a
 * plain stacked hero (headline, text, buttons) and the ring is left out.
 *
 * Calm by default: the entrance plays once, the ring turns slowly, and
 * prefers-reduced-motion stops all of it.
 */

const CSS = `
:where(.oh *){box-sizing:border-box;margin:0;padding:0}
.oh{position:relative;width:100%;aspect-ratio:1440/981;overflow:hidden;background:radial-gradient(ellipse 72% 54% at 50% -10%,rgba(255,154,61,.22),transparent 64%),radial-gradient(ellipse 46% 42% at 79% 58%,rgba(255,183,105,.16),transparent 72%),radial-gradient(ellipse 52% 42% at 18% 80%,rgba(255,154,61,.11),transparent 74%),linear-gradient(180deg,#fff8ef 0%,#fbfaf7 42%,#fdf7ee 100%)}
.oh .oh-stage{position:absolute;left:50%;top:0;width:1440px;height:981px;transform:translateX(-50%) scale(var(--oh-s,1));transform-origin:50% 0;font-family:var(--font-sans-inter,"Inter"),system-ui,sans-serif;color:#111;-webkit-font-smoothing:antialiased;line-height:normal;letter-spacing:normal;text-align:left;font-weight:400}
.oh a{color:inherit;text-decoration:none}
.oh .abs{position:absolute}
.oh .m-top,.oh .m-actions{display:contents}
.oh .m-burger,.oh .m-panel,.oh .m-trust{display:none}

/* nav */
.oh .logo{left:84px;top:30px;font-size:22px;font-weight:600;letter-spacing:-.035em;line-height:28px}
.oh .logo sup{font-size:10px;font-weight:500;vertical-align:top;position:relative;top:-1px;margin-left:1px;line-height:inherit}
.oh .menu{left:520px;top:26px;width:397px;height:38px;border-radius:19px;background:#fbfaf7;box-shadow:inset 0 0 0 1px #ebe9e4,0 1px 2px rgba(0,0,0,.03);display:flex;align-items:center;padding:0 4px}
.oh .menu a{height:30px;border-radius:15px;display:grid;place-items:center;font-size:14px;font-weight:500;color:#1b1b1b;letter-spacing:-.01em;transition:background .25s;flex:1;text-align:center}
.oh .menu a:hover{background:#f1efea}
.oh .menu a.on{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.06),0 4px 10px -4px rgba(0,0,0,.08)}
.oh .app{left:1224px;top:26px;width:133px;height:38px;border-radius:19px;background:#151515;color:#fff;display:flex;align-items:center;justify-content:center;gap:7px;font-size:14px;font-weight:500;letter-spacing:-.01em}
.oh .locale{left:1030px;top:26px;width:180px;display:flex;justify-content:flex-end;z-index:40}
.oh .app svg,.oh .btn svg{width:12px;height:12px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .app:hover svg{transform:translate(2px,-2px)}

/* headline */
.oh .h1{left:0;right:0;top:131px;z-index:3;text-align:center;font-family:var(--font-newsreader),"Newsreader",Georgia,serif;color:#121212}
.oh .h1 .l1{display:block;font-weight:500;font-size:calc(101.8px * var(--oh-title-scale,1));line-height:88px;font-variation-settings:'opsz' 72;letter-spacing:-.077em;word-spacing:.09em;transform:translateX(-4.5px) scaleX(.935)}
.oh .h1 .l2{display:block;font-style:italic;font-weight:400;font-size:calc(98.4px * var(--oh-title-scale,1));line-height:88px;font-variation-settings:'opsz' 72;letter-spacing:-.072em;word-spacing:.09em;transform:translateX(2.5px) scaleX(.987)}
.oh .sub{left:0;right:0;top:325px;z-index:2;text-align:center;font-size:17.5px;line-height:23px;color:#5f5e5b;letter-spacing:-.01em}
.oh .btn{top:392px;height:48px;border-radius:24px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:15.5px;font-weight:500;letter-spacing:-.015em;cursor:pointer}
.oh .go{left:435px;top:387px;width:314px;height:58px;background:transparent}
.oh .go > a{color:#fff}
.oh .go > a svg{width:18px;height:18px}
.oh .watch{left:765px;width:240px;background:#fdfcfa;box-shadow:inset 0 0 0 1px #ecebe7,0 6px 18px -12px rgba(0,0,0,.18)}
.oh .watch i{width:21px;height:21px;border-radius:50%;background:#141414;display:grid;place-items:center}
.oh .watch i svg{width:8px;height:8px;margin-left:1.5px}

/* centre: the head in its orbit of panels */
.oh .scene{left:0;top:0;width:1440px;height:981px;perspective:1980px;perspective-origin:907px 747px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .man{position:absolute;left:359px;top:462px;width:720px;height:537px;max-width:none;transform:translateZ(0)}
.oh .ringwrap{position:absolute;left:729px;top:689px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.7deg) rotateZ(-2.8deg)}
.oh .spin,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(30,30,30,.15);clip-path:inset(0 0 50% 0)}
.oh .st{position:absolute;overflow:hidden;transition:opacity .5s}
.oh .pn{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden}
.oh .pn.glass{background:linear-gradient(100deg,#efefed,#f8f8f7 42%,#e3e3e1);box-shadow:inset 0 0 0 1px #fff,inset 0 -14px 24px rgba(0,0,0,.04)}
.oh .pn.tile{box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
.oh .pn.t-a{background:linear-gradient(150deg,#e8e2d4,#cbbfa6 60%,#8f826a)}
.oh .pn.t-b{background:linear-gradient(150deg,#dfe6f2,#aebcd4 62%,#6d7c95)}
.oh .pn.t-c{background:linear-gradient(150deg,#e3ecd8,#b8c9a6 62%,#79886a)}
.oh .pn.drk{background:linear-gradient(90deg,#2c2c2c,#8d8d8d 65%,#d9d9d7)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .35s}
.oh .bk .pn .ct{opacity:0}
.oh .bk .pn,.oh .bk .pn.tile,.oh .bk .pn.drk{background:#ebebe9!important;box-shadow:none}
.oh .pn i{position:absolute;left:20px;top:50%;width:27px;height:27px;margin-top:-13.5px;border-radius:8px;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}
.oh .pn i svg{width:13px;height:13px}
.oh .pn b{position:absolute;left:58px;font-size:19.5px;font-weight:500;letter-spacing:-.025em;color:#191919;line-height:20px}
.oh .pn small{position:absolute;left:58px;font-size:10.4px;color:#5f5e5b;letter-spacing:-.005em;white-space:nowrap}
.oh .pn .dk{position:absolute;left:20px;top:50%;transform:translateY(-50%);color:#f4f4f2;font-size:15px;font-weight:500;letter-spacing:-.02em}
.oh .ic-g{background:linear-gradient(150deg,#e2fc94,#acdf40)}.oh .ic-p{background:linear-gradient(150deg,#d2c3ff,#9c84f4)}.oh .ic-o{background:linear-gradient(150deg,#ffc996,#ff964a)}.oh .ic-b{background:linear-gradient(150deg,#b9d4ff,#5e8ff0)}.oh .ic-k{background:linear-gradient(150deg,#ffc0d2,#ef6f98)}.oh .ic-t{background:linear-gradient(150deg,#a8f0de,#38c4a2)}
.oh .lines{left:0;top:0;width:1440px;height:981px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:#cfcdc8;stroke-width:1.1}
.oh .lines .pulse{stroke:#8f8d88;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}

/* floating notes */
.oh .card{position:absolute;border-radius:24px;background:#fdfdfc;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 0 0 1px rgba(0,0,0,.035),0 22px 40px -22px rgba(40,35,25,.28)}
.oh .cardL{left:110px;top:264px;width:201px;height:197px;transform:rotate(-6deg)}
.oh .cardR{left:1137px;top:366px;width:187px;height:185px;transform:rotate(8deg);border-radius:22px}
.oh .cardL .wave{position:absolute;left:30px;top:31px;width:33px;height:33px;border-radius:50%;background:#f0efec;display:flex;align-items:center;justify-content:center;gap:2.4px}
.oh .wave b{width:2px;border-radius:2px;background:#151515;animation:oh-eq 1.2s ease-in-out infinite}
.oh .wave b:nth-child(1){height:5px;animation-delay:-.2s}.oh .wave b:nth-child(2){height:11px;animation-delay:-.5s}.oh .wave b:nth-child(3){height:16px;animation-delay:-.1s}.oh .wave b:nth-child(4){height:11px;animation-delay:-.7s}.oh .wave b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .card h4{position:absolute;font-size:17.5px;line-height:20.5px;font-weight:500;letter-spacing:-.025em;color:#151515}
.oh .card p{position:absolute;font-size:14.5px;line-height:18.5px;color:#5f5e5b;letter-spacing:-.01em}
.oh .cardL h4{left:31px;top:83px}.oh .cardL p{left:31px;top:128px}
.oh .cardR h4{left:27px;top:81px}.oh .cardR p{left:25px;top:129px}
.oh .stack{position:absolute;left:30px;top:26px;display:flex}
.oh .stack i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:600;color:#222;background:#eceae5;box-shadow:0 0 0 2px #fdfdfc;margin-right:-8px}
.oh .stack i:nth-child(2){background:#e2e8f4}.oh .stack i:nth-child(3){background:#e6efdc}
.oh .stack i.plus{background:#fff;font-size:17px;font-weight:300;box-shadow:0 4px 12px -4px rgba(0,0,0,.18),0 0 0 2px #fdfdfc}

/* badge */
.oh .badge{left:1290px;top:150px;width:90px;height:90px}
.oh .badge .orb{width:90px;height:90px;animation:oh-spin 22s linear infinite}
.oh .badge text{font-family:"Inter",sans-serif;font-size:8.6px;font-weight:600;letter-spacing:.2em;fill:#232323}
.oh .badge .star{position:absolute;left:30.5px;top:30.5px;width:29px;height:29px}

/* corners */
.oh .tl-line{left:84px;top:731px;width:29px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .trusted{left:84px;top:747px;font-size:15.5px;line-height:19.5px;color:#6b6a67;letter-spacing:-.01em}
.oh .avs{left:84px;top:803px;display:flex}
.oh .avs i{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11.5px;font-weight:600;color:#22301a;background:#dfe8cf;box-shadow:0 0 0 2.5px #fbfaf7;margin-right:-8px}
.oh .avs i:nth-child(2){background:#e3e6f2}.oh .avs i:nth-child(3){background:#f2e4d6}.oh .avs i:nth-child(4){background:#e8e0ee}
.oh .avs i.plus{background:#fff;font-size:20px;font-weight:300;color:#1d1d1d;box-shadow:0 6px 16px -6px rgba(0,0,0,.22),0 0 0 2.5px #fbfaf7}
.oh .br-star{left:1271px;top:771px;width:22px;height:24px}
.oh .br-line{left:1224px;top:814px;width:28px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .calm{left:1270px;top:810px;font-size:16.2px;line-height:18.5px;color:#6b6a67;letter-spacing:-.01em}

/* motion */
@keyframes oh-rise{from{translate:0 10px}to{translate:0 0}}
@keyframes oh-drop{from{transform:translateY(-8px)}to{transform:none}}
@keyframes oh-head{from{transform:translateY(36px) scale(.98)}to{transform:none}}
@keyframes oh-popL{from{transform:rotate(-12deg) translate(-18px,12px) scale(.94)}to{transform:rotate(-6deg)}}
@keyframes oh-popR{from{transform:rotate(14deg) translate(18px,12px) scale(.94)}to{transform:rotate(8deg)}}
@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes oh-pulse{0%{stroke-dashoffset:26;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
@keyframes oh-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes oh-ringin{from{transform:translateY(60px) scale(.72)}to{transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

.oh .in-nav{animation:oh-drop .8s cubic-bezier(.2,.8,.2,1) .1s both}
.oh .h1 .l1{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .25s both}
.oh .h1 .l2{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .42s both}
.oh .sub{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .62s both}
.oh .go{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .78s both}
.oh .watch{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .86s both}
.oh .man{animation:oh-head 1.5s cubic-bezier(.2,.8,.2,1) .45s both}
.oh .ringwrap{animation:oh-ringin 1.8s cubic-bezier(.2,.8,.2,1) .7s both}
.oh .st,.oh .path{animation:oh-facein 1.2s ease .9s both}
.oh .cardL{animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both}
.oh .cardR{animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2.2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.6s infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit}
.oh .lines .base{stroke-dasharray:var(--len);animation:oh-draw 1.3s cubic-bezier(.5,0,.2,1) 1.5s both}
.oh .badge{animation:oh-pop .9s cubic-bezier(.2,1.3,.4,1) 1s both}
.oh .badge .star,.oh .br-star{animation:oh-twinkle 4s ease-in-out 2s infinite}
.oh .corner{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) 1.25s both}

/* a still frame for screenshots and automated checks */
.oh.still *,.oh.still *::before{animation:none!important}
.oh.still .lines .pulse{display:none}

/* phones: the stage becomes a stacked hero, the ring stays out */
@media (max-width:900px){
  .oh{height:auto;aspect-ratio:auto;overflow:visible}
  .oh .oh-stage{position:relative;left:auto;width:100%;height:auto;transform:none;transform-origin:initial;display:flex;flex-direction:column;align-items:center;gap:16px;padding:20px 20px 26px}
  .oh .abs{position:relative;left:auto;top:auto;right:auto;width:auto;height:auto}
  .oh .m-top{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;position:relative;z-index:80}
  .oh .m-actions{display:flex;align-items:center;gap:6px}
  .oh .m-burger{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex-shrink:0;width:44px;height:44px;border:1px solid #e7e4dd;border-radius:999px;background:rgba(255,255,255,.8);box-shadow:0 1px 2px rgba(0,0,0,.04);cursor:pointer}
  .oh .m-burger:focus-visible{outline:2px solid #151515;outline-offset:2px}
  .oh .m-burger span{display:block;width:16px;height:1.8px;border-radius:2px;background:#151515;transition:transform .22s ease,opacity .18s ease}
  .oh .m-burger[aria-expanded="true"] span:nth-child(1){transform:translateY(5.8px) rotate(45deg)}
  .oh .m-burger[aria-expanded="true"] span:nth-child(2){opacity:0}
  .oh .m-burger[aria-expanded="true"] span:nth-child(3){transform:translateY(-5.8px) rotate(-45deg)}
  .oh .logo{font-size:20px;z-index:2}
  /* The top-right pill repeats the primary button right below: drop it here. */
  .oh .app,.oh .scene,.oh .lines,.oh .card,.oh .badge,.oh .tl-line,.oh .trusted,.oh .avs,.oh .br-star,.oh .br-line,.oh .calm{display:none}
  .oh .locale{width:auto;justify-content:flex-end;margin-top:0;z-index:2}
  /* Keep the selector's own spacing (its CSS module); only drop the pill frame. */
  .oh .locale > div > button{width:auto;border-color:transparent;background:transparent;box-shadow:none}
  .oh .locale .ls-label{display:none}
  .oh .locale .ls-code{display:inline}
  .oh .menu{display:none}
  .oh .m-panel{display:none;flex-direction:column;gap:2px;position:absolute;left:12px;right:12px;top:68px;z-index:75;padding:8px;border:1px solid #ebe7df;border-radius:20px;background:#fffdf9;box-shadow:0 24px 50px -18px rgba(40,35,25,.35);animation:oh-menu-in .22s cubic-bezier(.2,.8,.2,1) both}
  .oh .m-panel.on{display:flex}
  .oh .m-panel a{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:10px 14px;border-radius:12px;font-size:16px;font-weight:500;line-height:1.25;color:#151515;letter-spacing:-.01em;text-align:start}
  .oh .m-panel a:hover,.oh .m-panel a:focus-visible{background:#f4f0e8;outline:none}
  .oh .m-panel a.on{background:#fff;box-shadow:inset 0 0 0 1px #ebe7df}
  .oh .m-panel a svg{flex:none;width:13px;height:13px;color:#6b6862}
  @keyframes oh-menu-in{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}
  .oh .h1{margin-top:4px;width:100%;max-width:600px;text-align:center}
  .oh .h1 .l1,.oh .h1 .l2{font-size:clamp(27px,7.5vw,38px);line-height:1.05;transform:none;letter-spacing:-.045em;text-wrap:balance;overflow-wrap:break-word;hyphens:auto}
  .oh .sub{max-width:36ch;margin:0 auto;font-size:14.5px;line-height:1.45;text-align:center}
  .oh .btn{width:100%;max-width:540px;height:46px}
  .oh .go,.oh .watch{left:auto}
  .oh .go{height:56px}
  .oh .watch{height:44px;padding:0 12px;font-size:14px;line-height:1.15;text-align:center}
  .oh .watch i{flex-shrink:0}
  .oh .m-trust{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;max-width:540px;margin-top:-2px}
  .oh .m-avs{display:flex;flex-shrink:0}
  .oh .m-avs i{width:29px;height:29px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:9px;font-weight:600;color:#22301a;background:#dfe8cf;box-shadow:0 0 0 2px #fbfaf7;margin-right:-6px}
  .oh .m-avs i:nth-child(2){background:#e3e6f2}
  .oh .m-avs i:nth-child(3){background:#f2e4d6}
  .oh .m-avs i.plus{background:#fff;font-size:16px;font-weight:300;box-shadow:0 4px 12px -5px rgba(0,0,0,.2),0 0 0 2px #fbfaf7}
  .oh .m-trust-label{font-size:12.5px;line-height:1.25;color:#6b6a67;letter-spacing:-.01em;text-align:start}
  [dir="rtl"] .oh .m-panel a svg{transform:scaleX(-1)}
}

@media (prefers-reduced-motion:reduce){
  .oh *,.oh *::before,.oh *::after{animation:none!important;transition:none!important}
  .oh .lines .pulse{display:none}
}
`;

const CHAT = '<svg viewBox="0 0 12 12"><path d="M6 1.3C3.2 1.3 1.2 3.1 1.2 5.4c0 1.2.6 2.3 1.6 3l-.4 2 2.1-1.1c.5.1 1 .2 1.5.2 2.8 0 4.8-1.8 4.8-4.1S8.8 1.3 6 1.3z" fill="#fff"/></svg>';

type Kind = "card" | "tile" | "glass" | "drk";
type Panel = {
  /** Where the panel starts on the ring, in degrees. */
  phi: number;
  /** How much of the ring it covers. */
  arc: number;
  y: number;
  h: number;
  kind: Kind;
  icon?: string;
  key?: keyof HeroPanelsCopy;
  title?: string;
  note?: string;
  tile?: "a" | "b" | "c";
};

const DEFAULT_PANELS: HeroPanelsCopy = {
  prospects: { title: "Prospects", note: "700 contacts" },
  email: { title: "E-mail", note: "réponses triées" },
  whatsapp: { title: "WhatsApp", note: "un seul fil" },
  calls: { title: "Appels", note: "IA, réservés" },
  inbox: { title: "Boîte mail", note: "rien raté" },
  pipeline: { title: "Pipeline", note: "étapes suivies" },
};

/** The panels around the portrait. Angles and heights match the design. */
const PANELS: Panel[] = [
  { phi: -18.1, arc: 33.5, y: -34.3, h: 84.2, kind: "card", icon: "ic-g", key: "prospects" },
  { phi: -4.9, arc: 29.2, y: 102, h: 74.5, kind: "card", icon: "ic-p", key: "email" },
  { phi: 47.3, arc: 38.9, y: 43.6, h: 74.1, kind: "card", icon: "ic-o", key: "whatsapp" },
  { phi: -41.5, arc: 29.6, y: 86.4, h: 89.7, kind: "tile", tile: "b" },
  { phi: 44.3, arc: 29, y: 157.6, h: 75.6, kind: "tile", tile: "c" },
  { phi: -103.8, arc: 24, y: -30, h: 92, kind: "card", icon: "ic-b", key: "calls" },
  { phi: 112.6, arc: 20.8, y: -22, h: 90, kind: "drk", title: "CRM" },
  { phi: -105.2, arc: 21, y: 90.9, h: 73, kind: "tile", tile: "a" },
  { phi: -127.3, arc: 16, y: 72.5, h: 78, kind: "glass" },
  { phi: 115.5, arc: 25, y: 120, h: 70, kind: "card", icon: "ic-k", key: "inbox" },
  { phi: 150, arc: 22, y: -30, h: 92, kind: "card", icon: "ic-t", key: "pipeline" },
  { phi: 178, arc: 26, y: 70, h: 84, kind: "tile", tile: "b" },
  { phi: -150, arc: 22, y: -25, h: 100, kind: "glass" },
  { phi: -175, arc: 18, y: 150, h: 50, kind: "glass" },
];

const AVATARS = ["CM", "AL", "SB"];
const TRUST = ["CM", "AL", "SB", "JD"];

/** Keywords that define the tool, shown after "Prospection, relances et". */
const HEADLINE_WORDS = ["rendez-vous", "réponses", "campagnes", "contacts"] as const;

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export interface OrbitHeroProps {
  brand?: string;
  titleLine1?: string;
  /** Italic serif line, under the first one. Can be a word rotator. */
  titleLine2?: ReactNode;
  /** Put line breaks with \n. */
  subtitle?: string;
  primaryCta?: string;
  secondaryCta?: string;
  primaryHref?: string;
  secondaryHref?: string;
  /** Menu entries, in order. */
  nav?: { label: string; href: string }[];
  /** Index of the highlighted menu entry. */
  activeNav?: number;
  /** Label of the pill at the top right. */
  appLabel?: string;
  /** Where the top-right pill goes; defaults to the primary button. */
  appHref?: string;
  /** Accessible label of the section menu. */
  navLabel?: string;
  /** Language dropdown rendered in the top bar (and above the headline on phones). */
  localeSelector?: ReactNode;
  /** Copy of the small cards that turn around the portrait. */
  panelsCopy?: HeroPanelsCopy;
  /** Optional override; otherwise the headline shrinks a little for long lines. */
  headlineScale?: number;
  /** Text on the turning badge, in capitals. */
  badge?: string;
  cardLeft?: { title: string; line: string };
  cardRight?: { title: string; line: string };
  trusted?: string;
  calm?: string;
  /** Seconds for one full turn of the ring. */
  ringSeconds?: number;
  className?: string;
}

export function OrbitHero({
  brand = "ICEKEY",
  titleLine1 = "Prospection, relances",
  titleLine2 = (
    <>
      et <SlotWord words={HEADLINE_WORDS} /> au même endroit.
    </>
  ),
  subtitle = `Pour les cabinets de recrutement et les chasseurs de têtes.\nICEKEY travaille votre vivier existant, puis ajoute des décideurs vérifiés à la demande.`,
  primaryCta = ORDER_LINK.label,
  secondaryCta = SPACE_LINK.label,
  primaryHref = ORDER_LINK.href,
  secondaryHref = "/demo",
  nav = [
    { label: "L’aperçu", href: "#apercu" },
    { label: "Fonctions", href: "#fonctions" },
    { label: "Le prix", href: "#pricing" },
  ],
  activeNav = 0,
  appLabel = "Le prix",
  appHref = "#pricing",
  navLabel = "Sections",
  localeSelector,
  panelsCopy = DEFAULT_PANELS,
  headlineScale,
  badge = "GESTION + PROSPECTION",
  cardLeft = { title: "Réponse reçue.", line: "Fiche, historique\net brouillon." },
  cardRight = { title: "Vos campagnes.", line: "E-mail, LinkedIn,\nWhatsApp, relances." },
  trusted = "Un espace\npar cabinet.",
  calm = "Réponses triées\nle matin.",
  ringSeconds = 46,
  className,
}: OrbitHeroProps) {
  const root = useRef<HTMLElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // The phone menu is for phones only: close it if the window becomes a desktop.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = () => {
      if (query.matches) setMobileOpen(false);
    };
    query.addEventListener("change", closeOnDesktop);
    return () => query.removeEventListener("change", closeOnDesktop);
  }, []);

  // The phone menu closes with Escape and gives focus back to its button.
  useEffect(() => {
    if (!mobileOpen) return;
    const panel = mobilePanelRef.current;
    const firstLink = panel?.querySelector<HTMLElement>("a");
    firstLink?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        burgerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  // Scale the 1440px stage to the section's width.
  useIso(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => el.style.setProperty("--oh-s", String(e.contentRect.width / 1440)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build the ring: each panel is cut into thin vertical strips laid on a
  // cylinder, so it bends. The ring is tilted and seen from below.
  useIso(() => {
    const rootEl = root.current;
    const spin = spinRef.current;
    if (!rootEl || !spin) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A still frame for screenshots, and no motion at all for reduced motion.
    if (navigator.webdriver || reduced || /[?&]still/.test(location.search)) rootEl.classList.add("still");
    // The stage hides the ring on phones: do not build a hundred strips for nothing.
    if (window.matchMedia("(max-width: 900px)").matches) return;

    const R = 339;
    // Fewer, slightly wider strips: the cylinder still bends, with about a
    // third fewer nodes to build and transform on every frame.
    const MAXSTEP = 4.6;
    const SPEED = 360 / ringSeconds;
    spin.innerHTML = "";
    spin.parentNode?.querySelector(".path")?.remove();

    const path = document.createElement("div");
    path.className = "path";
    path.style.cssText =
      "width:" + 2 * (R + 3) + "px;height:" + 2 * (R + 3) + "px;left:" + -(R + 3) + "px;top:" + -(R + 3) + "px;transform:translateY(-52px) rotateX(90deg)";
    spin.parentNode?.insertBefore(path, spin);

    const panels = PANELS.map((p) => {
      const text = p.key ? panelsCopy[p.key] : { title: p.title ?? "", note: p.note ?? "" };
      const n = Math.ceil(p.arc / MAXSTEP);
      const d = p.arc / n;
      const rad = Math.PI / 180;
      const W = R * p.arc * rad;
      const slice = W / n;
      const chord = 2 * R * Math.sin((d * rad) / 2) + 1.2;
      const el = document.createElement("div");
      el.className = "pnl";
      let html = "";
      for (let i = 0; i < n; i++) {
        const a = p.phi - p.arc / 2 + d * (i + 0.5);
        html +=
          '<div class="st" style="width:' +
          chord.toFixed(2) +
          "px;height:" +
          p.h +
          "px;left:" +
          (-chord / 2).toFixed(2) +
          "px;top:" +
          (p.y - p.h / 2) +
          "px;transform:rotateY(" +
          a.toFixed(3) +
          "deg) translateZ(" +
          (R * Math.cos((d * rad) / 2)).toFixed(2) +
          'px)"><div style="position:absolute;top:0;left:' +
          (-(i * slice) - (chord - slice) / 2).toFixed(2) +
          'px">' +
          '<div class="pn ' +
          (p.kind === "tile" ? "tile t-" + p.tile : p.kind === "drk" ? "drk" : "glass") +
          '" style="width:' +
          W.toFixed(1) +
          "px;height:" +
          p.h +
          'px">' +
          (p.kind === "drk"
            ? '<span class="dk">' + (p.title ?? "") + "</span>"
            : p.kind === "card"
              ? '<div class="ct"><i class="' +
                p.icon +
                '">' +
                CHAT +
                "</i><b style=\"top:" +
                (p.h / 2 - 21) +
                'px">' +
                text.title +
                "</b><small style=\"top:" +
                (p.h / 2 + 4) +
                'px">' +
                text.note +
                "</small></div>"
              : "") +
          "</div></div></div>";
      }
      el.innerHTML = html;
      spin.appendChild(el);
      return { el, phi: p.phi, back: null as boolean | null };
    });

    const place = (a: number) => {
      spin.style.transform = "rotateY(" + a.toFixed(2) + "deg)";
      panels.forEach((p) => {
        const b = Math.cos(((p.phi + a) * Math.PI) / 180) < 0.02;
        if (b !== p.back) {
          p.back = b;
          p.el.classList.toggle("bk", b);
        }
      });
    };
    place(0);
    if (rootEl.classList.contains("still")) return () => path.remove();

    // The ring only turns while the hero is on screen and the tab is visible.
    // Offscreen, it costs nothing.
    let raf = 0;
    let running = false;
    let angle = 0;
    let last = 0;
    const frame = (now: number) => {
      if (!running) return;
      const delta = Math.min(now - last, 64);
      last = now;
      angle += (delta / 1000) * SPEED;
      place(angle);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const visibility = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.01 },
    );
    visibility.observe(rootEl);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      path.remove();
    };
  }, [ringSeconds, panelsCopy]);

  const sub = subtitle.split("\n");
  const titleLine2Text = typeof titleLine2 === "string" ? titleLine2 : "";
  const longestTitle = Math.max(titleLine1.length, titleLine2Text.length || 24);
  const titleScale =
    headlineScale ??
    (longestTitle > 34 ? 0.76 : longestTitle > 30 ? 0.84 : longestTitle > 26 ? 0.92 : 1);
  return (
    <section id="top" ref={root} className={"oh" + (className ? " " + className : "")} aria-label="ICEKEY">
      <style>{CSS}</style>
      <div className="oh-stage">
        <div className="m-top">
          <a className="abs logo in-nav" href="#top">
            {brand}
            <sup>°</sup>
          </a>
          <div className="m-actions">
            <div className="abs locale">{localeSelector}</div>
            <button
              ref={burgerRef}
              type="button"
              className="m-burger"
              aria-label={navLabel}
              aria-expanded={mobileOpen}
              aria-controls="oh-mobile-menu"
              onClick={() => setMobileOpen((open) => !open)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
        <nav className="abs menu in-nav" aria-label={navLabel}>
          {nav.map((item, i) => (
            <a key={item.label} href={item.href} className={i === activeNav ? "on" : undefined} aria-current={i === activeNav ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="abs app in-nav" href={appHref ?? primaryHref}>
          {appLabel} <Arrow d="M3 9L9 3M4 3h5v5" />
        </a>
        <div
          ref={mobilePanelRef}
          id="oh-mobile-menu"
          className={"m-panel" + (mobileOpen ? " on" : "")}
        >
          <nav aria-label={navLabel}>
            {nav.map((item, i) => (
              <a
                key={item.label}
                href={item.href}
                className={i === activeNav ? "on" : undefined}
                aria-current={i === activeNav ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <span>{item.label}</span>
                <Arrow d="M2 6h8M6 2l4 4-4 4" />
              </a>
            ))}
          </nav>
        </div>

        <h1 className="abs h1" style={{ "--oh-title-scale": titleScale } as CSSProperties}>
          <span className="l1">{titleLine1}</span>
          <span className="l2">{titleLine2}</span>
        </h1>
        <p className="abs sub">
          {sub.map((l, i) => (
            <span key={i} className={i > 0 ? "sub-extra" : "sub-first"}>
              {i > 0 && <br />}
              {l}
            </span>
          ))}
        </p>
        <div className="abs btn go">
          <OrderCtaButton href={primaryHref} label={primaryCta} width="full" height="full" />
        </div>
        <a className="abs btn watch" href={secondaryHref}>
          <i>
            <svg viewBox="0 0 8 8">
              <path d="M1 .6v6.8L7 4z" fill="#fff" />
            </svg>
          </i>
          {secondaryCta}
        </a>
        <div className="abs m-trust corner">
          <span className="m-avs" aria-hidden="true">
            {TRUST.slice(0, 3).map((a) => (
              <i key={a}>{a}</i>
            ))}
            <i className="plus">+</i>
          </span>
          <span className="m-trust-label">{trusted.split("\n").join(" ")}</span>
        </div>

        <svg className="abs lines" viewBox="0 0 1440 981" aria-hidden="true">
          <path className="base" style={{ "--len": "240" } as CSSProperties} d="M219 446C219 520 262 598 420 612" />
          <path className="base" style={{ "--len": "230" } as CSSProperties} d="M1216 548C1214 604 1176 646 1016 662" />
          <path className="pulse" d="M219 446C219 520 262 598 420 612" />
          <path className="pulse r" d="M1216 548C1214 604 1176 646 1016 662" />
        </svg>

        <div className="abs scene" aria-hidden="true">
          <div className="world">
            <Image
              className="man"
              src="/orbit-head.webp"
              alt=""
              width={720}
              height={537}
              sizes="(min-width: 901px) 720px, 1px"
              quality={82}
              loading="lazy"
              fetchPriority="low"
            />
            <div className="ringwrap">
              <div className="orb">
                <div className="spin" ref={spinRef} />
              </div>
            </div>
          </div>
        </div>

        <div className="card cardL">
          <div className="float">
            <span className="wave">
              <b />
              <b />
              <b />
              <b />
              <b />
            </span>
            <h4>
              {cardLeft.title.split("\n").map((l, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {l}
                </span>
              ))}
            </h4>
            <p>
              {cardLeft.line.split("\n").map((l, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {l}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="card cardR">
          <div className="float">
            <span className="stack">
              {AVATARS.map((a) => (
                <i key={a}>{a}</i>
              ))}
              <i className="plus">+</i>
            </span>
            <h4>
              {cardRight.title.split("\n").map((l, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {l}
                </span>
              ))}
            </h4>
            <p>
              {cardRight.line.split("\n").map((l, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {l}
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className="abs badge" aria-hidden="true">
          <svg className="orb" viewBox="0 0 90 90">
            <defs>
              <path id="oh-circ" d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" />
            </defs>
            <text>
              <textPath href="#oh-circ" startOffset="0" textLength="222">
                {badge}
              </textPath>
            </text>
          </svg>
          <svg className="star" viewBox="-15 -15 30 30">
            <path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" fill="#e8791e" />
          </svg>
        </div>

        <span className="abs tl-line corner" aria-hidden="true" />
        <p className="abs trusted corner">
          {trusted.split("\n").map((l, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {l}
            </span>
          ))}
        </p>
        <div className="abs avs" aria-hidden="true">
          {TRUST.map((a) => (
            <i key={a}>{a}</i>
          ))}
          <i className="plus">+</i>
        </div>

        <svg className="abs br-star" viewBox="-11 -12 22 24" aria-hidden="true">
          <path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" fill="#e8791e" />
        </svg>
        <span className="abs br-line corner" aria-hidden="true" />
        <p className="abs calm corner">
          {calm.split("\n").map((l, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {l}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

export default OrbitHero;
