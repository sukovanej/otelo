import Icon, { type IconProps } from "./icon";
import { LINE_STROKE } from "./line-stroke";

export default function FilterIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" {...LINE_STROKE} />
    </Icon>
  );
}
