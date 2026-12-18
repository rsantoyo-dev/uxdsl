import AgentGuidance from '../AgentGuidance'


export function ShadowAgentGuidance() {
  return <>
    <AgentGuidance id="ai-shadows-guide" title="How an AI agent should use Shadows">
      <p><strong>Responsibility: maintain shared depth treatments and their responsive behavior.</strong> Preserve intent, not just the current computed value.</p>
      <ul>
        <li>Inspect the effective <code>shadows</code> configuration, breakpoints and referenced color or spacing tokens before selecting a preset.</li>
        <li>Reuse an appropriate configured <code>shadow(key)</code> for box shadows (the former <code>elevation()</code> alias fails as <code>UXD_SYNTAX_REMOVED</code>). Do not infer visual strength from a numeric key or confuse depth with z-index.</li>
        <li>Preserve layers, nested color functions, inset flags, units and token references. Do not split shadow expressions with a simple comma-based parser.</li>
        <li>Do not copy resolved shadow values into a component that should remain connected to a shared preset.</li>
        <li>Change a shared preset only when all its consumers should follow. Select another preset or use native CSS for a deliberate local exception.</li>
        <li>Define new presets before use. Unknown references are errors; check existing presets before adding a duplicate.</li>
        <li>Use the shared generator and inspector for runtime and previews. Update source configuration rather than hand-editing generated CSS.</li>
        <li>Verify just below, at and just above transitions, intermediate persistence, multiple consumers, states, themes, clipping, focus visibility and invalid-update recovery.</li>
      </ul>
      <p><strong>Decision rule:</strong> Choose the shared Shadow treatment in the component. Define its appearance and responsive progression in the theme. Use local CSS for intentional exceptions.</p>
      <h3>Change one card or the whole preset?</h3>
      <p>Check the effective theme first. In the base theme, switching one card from <code>shadow(2)</code> to
        {' '}<code>shadow(1)</code> gives it a tighter shadow. The contained Input still uses <code>shadow(2)</code> on focus.</p>
      <pre><code className="language-css">{`.summary-card { box-shadow: shadow(1); }`}</code></pre>
      <p>For a shared change, edit <code>shadows[&quot;2&quot;]</code>. Keep every layer and breakpoint that should remain.
        Check the card and focus state in both modes. A preset that becomes <code>none</code> cannot be combined with other shadows in a list.</p>
    </AgentGuidance>
  </>
}
