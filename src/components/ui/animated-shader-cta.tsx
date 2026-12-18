"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { OrderCtaButton } from "@/components/ui/order-cta-button";
import { cn } from "@/utils/cn";
import { firstSentence } from "@/lib/i18n/mobile";

/**
 * A closing call to action over an animated WebGL shader.
 *
 * The shader is the one from the original "animated shader hero" (Matthias
 * Hurrle), adapted to a section: it fills its container instead of the window,
 * renders at a capped pixel ratio, stops when it leaves the screen, and draws
 * a single still frame when the visitor asks for reduced motion. Browsers
 * without WebGL2, or with a lost GPU context, keep the warm gradient below.
 *
 * `background="none"` paints no shader or background of its own, so a shared
 * backdrop such as the gradient bars can show through without changing the CTA
 * content.
 */

type CtaLink = {
  label: string;
  href: string;
};

type ShaderCtaProps = {
  line1: string;
  line2: string;
  subtitle: string;
  primary: CtaLink;
  secondary?: CtaLink;
  className?: string;
  /** "none" lets a shared backdrop (the gradient bars) show through. */
  background?: "shader" | "none";
};

const VERTEX_SHADER = `#version 300 es
precision highp float;
in vec4 position;
void main(){gl_Position=position;}`;

const FRAGMENT_SHADER = `#version 300 es
/*********
* made by Matthias Hurrle (@atzedent)
*/
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
#define FC gl_FragCoord.xy
#define T time
#define R resolution
#define MN min(R.x,R.y)
float rnd(vec2 p) {
  p=fract(p*vec2(12.9898,78.233));
  p+=dot(p,p+34.56);
  return fract(p.x*p.y);
}
float noise(in vec2 p) {
  vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
  float
  a=rnd(i),
  b=rnd(i+vec2(1,0)),
  c=rnd(i+vec2(0,1)),
  d=rnd(i+1.);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p) {
  float t=.0, a=1.; mat2 m=mat2(1.,-.5,.2,1.2);
  for (int i=0; i<5; i++) {
    t+=a*noise(p);
    p*=2.*m;
    a*=.5;
  }
  return t;
}
float clouds(vec2 p) {
	float d=1., t=.0;
	for (float i=.0; i<3.; i++) {
		float a=d*fbm(i*10.+p.x*.2+.2*(1.+i)*p.y+d+i*i+p);
		t=mix(t,d,a);
		d=a;
		p*=2./(i+1.);
	}
	return t;
}
void main(void) {
	vec2 uv=(FC-.5*R)/MN,st=uv*vec2(2,1);
	vec3 col=vec3(0);
	float bg=clouds(vec2(st.x+T*.5,-st.y));
	uv*=1.-.3*(sin(T*.2)*.5+.5);
	for (float i=1.; i<12.; i++) {
		uv+=.1*cos(i*vec2(.1+.01*i, .8)+i*i+T*.5+.1*uv.x);
		vec2 p=uv;
		float d=length(p);
		col+=.00125/d*(cos(sin(i)*vec3(1,2,3))+1.);
		float b=noise(i+p+bg*1.731);
		col+=.002*b/length(max(p,vec2(b*p.x*.02,p.y)));
		col=mix(col,vec3(bg*.25,bg*.137,bg*.05),d);
	}
	O=vec4(col,1);
}`;

class ShaderScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly uniforms: Partial<Record<"resolution" | "time", WebGLUniformLocation | null>> = {};
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private frame: number | null = null;

  constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
  }

  private compile(type: number, source: string): WebGLShader | null {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Shader compilation error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private release() {
    if (this.buffer) {
      this.gl.deleteBuffer(this.buffer);
      this.buffer = null;
    }
    if (this.program) {
      this.gl.deleteProgram(this.program);
      this.program = null;
    }
  }

  init(): boolean {
    const gl = this.gl;
    const vertex = this.compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    if (!vertex) return false;
    const fragment = this.compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!fragment) {
      gl.deleteShader(vertex);
      return false;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return false;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Shader link error:", gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return false;
    }

    this.program = program;
    const buffer = gl.createBuffer();
    if (!buffer) {
      this.release();
      return false;
    }
    this.buffer = buffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, -1, -1, 1, 1, 1, -1]), gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, "position");
    if (position < 0) {
      this.release();
      return false;
    }
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    this.uniforms.resolution = gl.getUniformLocation(program, "resolution");
    this.uniforms.time = gl.getUniformLocation(program, "time");
    return true;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    if (this.program) this.gl.viewport(0, 0, width, height);
  }

  render(time: number) {
    const gl = this.gl;
    const program = this.program;
    if (!program || !this.buffer) return;

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.uniform2f(this.uniforms.resolution ?? null, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.time ?? null, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private readonly loop = (now: number) => {
    this.render(now * 0.001);
    this.frame = requestAnimationFrame(this.loop);
  };

  play() {
    if (this.frame !== null) return;
    this.render(performance.now() * 0.001);
    this.frame = requestAnimationFrame(this.loop);
  }

  pause() {
    if (this.frame === null) return;
    cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  dispose() {
    this.pause();
    this.release();
  }
}

export function AnimatedShaderCta({
  line1,
  line2,
  subtitle,
  primary,
  secondary,
  className,
  background = "shader",
}: ShaderCtaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Weak laptops get the static CSS backdrop instead of a full WebGL loop.
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowPower = (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 4);
    if (lowPower) {
      canvas.style.display = "none";
      return;
    }

    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) {
      canvas.style.display = "none";
      return;
    }

    const scene = new ShaderScene(canvas, gl);
    if (!scene.init()) {
      scene.dispose();
      canvas.style.display = "none";
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;

    const sync = () => {
      if (reducedMotion.matches) {
        scene.pause();
        scene.render(9);
        return;
      }
      if (inView && !document.hidden) scene.play();
      else scene.pause();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);

    const resizeObserver = new ResizeObserver(() => {
      scene.resize();
      if (reducedMotion.matches) scene.render(9);
    });
    resizeObserver.observe(canvas);

    // A lost GPU context leaves an opaque canvas over the fallback: hide it.
    const onContextLost = (event: Event) => {
      event.preventDefault();
      scene.pause();
      canvas.style.display = "none";
    };

    const onVisibility = () => sync();
    const onPreference = () => sync();
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onPreference);
    canvas.addEventListener("webglcontextlost", onContextLost);

    scene.resize();
    sync();

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onPreference);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene.dispose();
    };
  }, []);

  return (
    <section
      className={cn(
        "relative isolate overflow-hidden",
        background === "shader" ? "bg-[#0a0705]" : "bg-transparent",
        className,
      )}
    >
      {background === "shader" ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(120%_130%_at_50%_0%,#4a2208_0%,#1b0e06_45%,#080504_100%)]"
          />
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-black/70"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_50%,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0.2)_58%,transparent_80%)]"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_78%_70%_at_50%_-8%,rgba(255,154,61,0.22),transparent_62%),radial-gradient(ellipse_48%_52%_at_88%_78%,rgba(232,121,30,0.12),transparent_72%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_64%_62%_at_50%_48%,rgba(10,7,5,0.64)_0%,rgba(10,7,5,0.24)_60%,transparent_86%)]"
          />
        </>
      )}

      <div className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-col items-center justify-center px-4 py-12 text-center sm:min-h-[520px] sm:px-5 sm:py-24">
        <h2 className="text-[30px] font-semibold leading-[1.06] tracking-[-0.035em] text-[#fbfaf7] sm:text-[56px] sm:leading-[0.98] lg:text-[64px]">
          <span className="block">{line1}</span>
          <span className="mt-1.5 block bg-gradient-to-r from-[#ffe7c2] via-[#ffc06a] to-[#ff9a3d] bg-clip-text pb-[0.1em] text-transparent forced-colors:bg-none forced-colors:text-[#fbfaf7]">
            {line2}
          </span>
        </h2>
        <p className="mt-6 hidden max-w-[54ch] text-[16px] leading-7 text-white/70 sm:block sm:text-[17px]">{subtitle}</p>
        <p className="mt-4 max-w-[36ch] text-[14px] leading-6 text-white/70 sm:hidden">
          {firstSentence(subtitle)}
        </p>
        <div className="mt-7 flex w-full flex-col items-center justify-center gap-2.5 sm:mt-9 sm:w-auto sm:flex-row sm:gap-3">
          <div className="w-full sm:w-[320px]">
            <OrderCtaButton href={primary.href} label={primary.label} width="full" height={52} onDark />
          </div>
          {secondary ? (
            <Link
              href={secondary.href}
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/25 bg-white/10 px-6 text-[15px] font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
            >
              {secondary.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default AnimatedShaderCta;
