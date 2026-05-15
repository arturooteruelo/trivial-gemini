import React from 'react';
import './CategoryBanner.css';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

export const ADULT_CATEGORIES = {
  blue: 'Geography',
  yellow: 'History',
  pink: 'Entertainment',
  brown: 'Arts & Literature',
  green: 'Science & Nature',
  orange: 'Sports & Hobbies'
};

export const KID_CATEGORIES = {
  blue: 'Social Science',
  yellow: 'Maths',
  pink: 'Spanish Vocab',
  brown: 'Spanish Lit',
  green: 'Natural Science',
  orange: 'English'
};

export default function CategoryBanner({ difficulty }) {
  const isKid = difficulty && difficulty.startsWith('kid-');
  const catNames = isKid ? KID_CATEGORIES : ADULT_CATEGORIES;

  return (
    <div className="category-banner">
      {CATEGORIES.map(color => (
        <div key={color} className="banner-item">
          <div className="banner-color-dot" style={{ backgroundColor: `var(--cat-${color})` }}></div>
          <span className="banner-text" style={{ color: `var(--cat-${color})` }}>
            {catNames[color]}
          </span>
        </div>
      ))}
    </div>
  );
}
