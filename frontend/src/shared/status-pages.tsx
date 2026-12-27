import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <div className="page">
      <h1 className="title">Deze pagina staat niet op het bord.</h1>
      <p className="mt-4">De link klopt niet, of de oefenronde bestaat niet meer.</p>
      <Link to="/" className="button button-primary mt-8">
        Naar de startpagina
      </Link>
    </div>
  );
}

export function ErrorPage({ error }: ErrorComponentProps) {
  const router = useRouter();
  const unavailable = error instanceof Error && error.message === "BACKEND_UNAVAILABLE";
  return (
    <div className="page" role="alert">
      <h1 className="title">{unavailable ? "De backend antwoordt niet." : "Er ging iets mis."}</h1>
      <p className="mt-4">
        {unavailable
          ? "Start de database en Spring Boot en probeer het opnieuw. De commando’s staan in de README."
          : "Je beoordelingen tot nu toe zijn bewaard. Probeer het opnieuw."}
      </p>
      <button type="button" className="button button-primary mt-8" onClick={() => router.invalidate()}>
        Opnieuw proberen
      </button>
    </div>
  );
}
