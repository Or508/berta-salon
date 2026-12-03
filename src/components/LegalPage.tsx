import { policies } from "../content/legal";
import { policyHref, type PolicyId } from "../domain/routes";

type Props = { id: PolicyId };

export function LegalPage({ id }: Props) {
  const policy = policies[id];

  return (
    <article className="legal" aria-labelledby={`policy-${policy.id}-title`}>
      <div className="legal__inner">
        <p className="legal__kicker">{policy.kicker}</p>
        <h1 className="legal__title" id={`policy-${policy.id}-title`}>
          {policy.title}
        </h1>
        <p className="legal__updated">Updated {policy.updated}</p>
        <p className="legal__lead">{policy.lead}</p>

        {policy.sections.map((section) => (
          <section className="legal__section" key={section.heading}>
            <h2>{section.heading}</h2>
            {section.blocks.map((block, index) =>
              block.kind === "list" ? (
                <ul key={index}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={index}>{block.text}</p>
              ),
            )}
          </section>
        ))}

        <nav className="legal__nav" aria-label="Policies">
          {(Object.keys(policies) as PolicyId[])
            .filter((entry) => entry !== policy.id)
            .map((entry) => (
              <a key={entry} href={policyHref(entry)}>
                {policies[entry].label}
              </a>
            ))}
          <a href="#top">Back to the salon</a>
        </nav>
      </div>
    </article>
  );
}
