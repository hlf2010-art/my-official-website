import BriefingInteractive from './BriefingInteractive';

/* Case-page poster: the live DeckBuddy editor frozen in its finished state,
   inert, so the facade swaps to the interactive demo at zero height delta. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function BriefingBoard(_props: { progress?: number }) {
  return <BriefingInteractive poster />;
}
