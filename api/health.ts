import { MODEL_NAME } from "../server/geminiAdvisor";

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: ApiResponse) {
  res.status(200).json({ status: "ok", model: MODEL_NAME });
}
