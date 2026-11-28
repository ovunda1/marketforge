// About (M11c): one paragraph and the code.
import { REPO_URL } from "../lib/links";
import { about as C } from "../copy";

export function About() {
  return (
    <div className="page about">
      <h1>{C.title}</h1>
      <p>{C.text}</p>
      <p><a href={REPO_URL}>{C.code}</a></p>
    </div>
  );
}
