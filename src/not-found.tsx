import { Link } from "@tanstack/react-router";

export const NotFound = () => (
  <div className="flex flex-col items-center gap-3 p-8 text-center">
    <p className="text-sm text-neutral-500">404</p>
    <h1 className="text-3xl font-semibold">This page went hollow</h1>
    <p className="text-neutral-400">
      The page you asked for is not part of any questline.
    </p>
    <Link to="/" className="underline underline-offset-4">
      Back to the shrine
    </Link>
  </div>
);
