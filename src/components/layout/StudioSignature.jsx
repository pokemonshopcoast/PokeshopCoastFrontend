import Sprite from '@/components/ui/Sprite';

/** Firma del estudio, última línea del pie. El conejo es su logo oficial (app/sprites.css). */
export default function StudioSignature() {
  return (
    <a
      href="https://blackrabbit.com.ar"
      target="_blank"
      rel="noopener"
      lang="en"
      className="group inline-flex min-h-[44px] items-center gap-2.5 px-2 text-[13px] text-coast-gray transition-colors hover:text-coast-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coast-ink md:-ml-2"
    >
      <Sprite name="conejo" className="h-[22px] w-[16.2px] text-coast-ink" />
      <span>
        Powered by <strong className="font-semibold text-coast-ink underline-offset-4 group-hover:underline">Black Rabbit</strong>
      </span>
    </a>
  );
}
