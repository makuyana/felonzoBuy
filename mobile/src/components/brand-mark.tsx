import Svg, { Path } from 'react-native-svg';

import { color } from '@/constants/brand';

const MARK =
  'M26 6h12v8H26zM8 14h48v32H8zM18 40V32a14 9 0 0 1 28 0v8H18zM4 46h56v8H4z';

type Props = {
  size?: number;
  color?: string;
};

export function BrandMark({ size = 24, color: fill = color.accent }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image">
      <Path fill={fill} fillRule="evenodd" d={MARK} />
    </Svg>
  );
}
