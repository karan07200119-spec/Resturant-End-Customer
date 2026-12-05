import { Star, ChefHat } from 'lucide-react';

export default function Tag({ kind }) {
  return kind === 'best'
    ? <span className="tag tag--best"><Star size={11} fill="currentColor" /> Best seller</span>
    : <span className="tag tag--chef"><ChefHat size={11} /> Chef&apos;s choice</span>;
}
