import { useConfigs } from '../i18n-hooks';

/* The ownership stamp. Independent work is a solid paper chip, company
   work an outlined one: the two read apart by form before the words are
   read, and neither needs colour. */
export default function Ownership({ independent, className = '' }: { independent: boolean; className?: string }) {
  const { galleryConfig } = useConfigs();
  return (
    <span className={`ownership font-sans-body ${independent ? 'is-own' : 'is-company'} ${className}`.trim()}>
      {independent ? galleryConfig.ownershipLabels.independent : galleryConfig.ownershipLabels.company}
    </span>
  );
}
