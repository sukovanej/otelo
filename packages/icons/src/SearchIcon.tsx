import Icon, { type IconProps } from "./icon";
import { LINE_STROKE } from "./line-stroke";

export default function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.3 10.3l3.2 3.2" {...LINE_STROKE} />
    </Icon>
  );
}
