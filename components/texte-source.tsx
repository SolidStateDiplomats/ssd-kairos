import { fragmentsSource } from "@/lib/licences";

export function TexteSource({ texte }: { texte: string }) {
  return (
    <>
      {fragmentsSource(texte).map((fragment, index) =>
        fragment.type === "lien" ? (
          <a
            key={index}
            className="text-brique underline-offset-2 hover:underline"
            href={fragment.href}
            target="_blank"
            rel="noreferrer"
          >
            {fragment.libelle}
          </a>
        ) : (
          <span key={index}>{fragment.texte}</span>
        ),
      )}
    </>
  );
}
