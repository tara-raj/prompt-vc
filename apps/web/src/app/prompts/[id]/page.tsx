import Link from "next/link";
import { listPrompts, showPrompt } from "@prompt-vc/core";

type Props = { params: Promise<{ id: string }> };

export default async function PromptDetailPage({ params }: Props) {
  const { id } = await params;
  // Resolve id prefix to full id by scanning list
  let fullId = id;
  let prompt;
  try {
    const prompts = await listPrompts(process.cwd());
    const match = prompts.find((p) => p.id.startsWith(id));
    if (match) fullId = match.id;
    prompt = await showPrompt(fullId, process.cwd());
  } catch (err) {
    return (
      <div className="max-w-2xl mx-auto py-10">
        <h1 className="text-2xl font-semibold mb-4">Prompt</h1>
        <div className="rounded border p-4 bg-red-50 text-red-800 mb-4">
          Could not load prompt. Ensure the prompt store is initialized and contains items.
        </div>
        <Link className="text-blue-600 hover:underline" href="/prompts">Back</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-10">
      <div className="mb-6">
        <Link className="text-blue-600 hover:underline" href="/prompts">← Back</Link>
      </div>
      <h1 className="text-2xl font-semibold mb-2">{prompt.path}</h1>
      <div className="text-xs text-gray-500 mb-6">{prompt.id}</div>
      <pre className="whitespace-pre-wrap rounded border p-4 bg-gray-50 text-sm">{prompt.content}</pre>
    </div>
  );
}



