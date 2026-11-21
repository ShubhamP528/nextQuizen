import { ImageResponse } from "next/og";
import ShareCard, { OG_SIZE } from "@/components/seo/ShareCard";

export const alt = "Quizen: online tests for schools, colleges and companies";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <ShareCard
      eyebrow="For schools, colleges and companies"
      title="Online tests your people can take anywhere. Results you can act on."
      footer="Timed, auto-graded, free to start"
    />,
    size
  );
}
