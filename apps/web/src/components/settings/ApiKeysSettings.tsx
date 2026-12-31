import type { ApiKey, CreatedApiKey } from "@boro/contracts";
import { API_KEY_NAME_LIMIT, isIdentityConfirmationRequired } from "@boro/contracts";
import { Button, Field, FieldGroup, FieldLabel, FormActions, Input, toast } from "@boro/ui-web";
import { Trans, useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { formatRelativeTime } from "../../lib/locale/relative-time";
import type { MacShell } from "../../lib/platform/shell";
import { macShell, notchKeyName } from "../../lib/platform/shell";
import { shellLinkAttempt, useShellLinked } from "../../lib/platform/use-shell-link";
import { useSave, useSpaceQueries } from "../../lib/query/query";
import { SpaceRpcProvider } from "../../lib/query/space-rpc";
import { errorText } from "../../lib/query/user-error";
import { useIdentityConfirmation } from "../account/ConfirmIdentityDialog";
import { ConfirmDialog } from "../ConfirmDialog";
import { CopyButton } from "../CopyButton";
import { SettingsGroup, SettingsRow } from "./SettingsRows";

/** Keys that let scripts and other agents use this account's bots. They belong to the person. */
export function ApiKeysSettings() {
  return (
    <SpaceRpcProvider spaceId={null}>
      <ApiKeysList />
    </SpaceRpcProvider>
  );
}

function ApiKeysList() {
  const { t } = useLingui();
  const queries = useSpaceQueries();
  const keys = useQuery(queries.apiKeys.list.queryOptions());
  const { withIdentityConfirmation, identityDialog } = useIdentityConfirmation();
  const nameId = useId();
  const [naming, setNaming] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [deleting, setDeleting] = useState<ApiKey | null>(null);
  const shell = macShell();
  const stale = [queries.apiKeys.list.queryKey()];
  const create = useSave({
    save: (name: string, rpc) => withIdentityConfirmation(() => rpc.apiKeys.create({ name })),
    stale,
    onSaved: (key) => {
      setNaming(null);
      setCreated(key);
    },
    onFailed: (error) => {
      if (!isIdentityConfirmationRequired(error))
        toast.error(errorText(error, t`Could not continue`));
    },
  });
  const revoke = useSave({
    save: (id: string, rpc) => rpc.apiKeys.revoke({ id }),
    stale,
    onSaved: () => setDeleting(null),
  });
  const revokeError = revoke.error ? errorText(revoke.error, t`Could not continue`) : null;

  return (
    <SettingsGroup title={<Trans>API keys</Trans>} data-testid="api-keys">
      {shell ? <NotchLink shell={shell} keys={keys.data} /> : null}
      <SettingsRow
        label={<Trans>Use your bots from scripts and other agents</Trans>}
        control={
          naming === null ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setCreated(null);
                setNaming("");
              }}
            >
              <Trans>Create key</Trans>
            </Button>
          ) : null
        }
      >
        {naming !== null ? (
          <form
            className="mt-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (naming.trim()) create.run(naming.trim());
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={nameId}>
                  <Trans>Key name</Trans>
                </FieldLabel>
                <Input
                  id={nameId}
                  value={naming}
                  maxLength={API_KEY_NAME_LIMIT}
                  autoFocus
                  onChange={(event) => setNaming(event.target.value)}
                />
              </Field>
              <FormActions>
                <Button type="button" variant="ghost" size="sm" onClick={() => setNaming(null)}>
                  <Trans>Cancel</Trans>
                </Button>
                <Button type="submit" size="sm" disabled={create.pending || !naming.trim()}>
                  <Trans>Create</Trans>
                </Button>
              </FormActions>
            </FieldGroup>
          </form>
        ) : null}
        {created ? <NewKey created={created} /> : null}
      </SettingsRow>
      {(keys.data ?? []).map((key) => (
        <SettingsRow
          key={key.id}
          label={
            <p className="flex min-w-0 items-baseline gap-2">
              <span className="truncate">{key.name}</span>
              <span className="shrink-0 font-mono text-body-sm text-muted-foreground">
                {key.start}…
              </span>
              <span className="shrink-0 text-body-sm text-muted-foreground">
                {key.lastUsedAt ? (
                  <Trans>Used {formatRelativeTime(key.lastUsedAt)}</Trans>
                ) : (
                  <Trans>Never used</Trans>
                )}
              </span>
            </p>
          }
          control={
            <Button
              variant="destructive-ghost"
              size="icon"
              aria-label={t`Delete ${key.name}`}
              onClick={() => setDeleting(key)}
            >
              <Trash2 />
            </Button>
          }
        />
      ))}
      {deleting ? (
        <ConfirmDialog
          onCancel={() => {
            setDeleting(null);
            revoke.reset();
          }}
          title={t`Delete "${deleting.name}"?`}
          description={<Trans>Anything using this key stops working.</Trans>}
          error={revokeError}
          busy={revoke.pending}
          onConfirm={() => revoke.run(deleting.id)}
          confirmLabel={revoke.pending ? <Trans>Deleting…</Trans> : <Trans>Delete</Trans>}
        />
      ) : null}
      {identityDialog}
    </SettingsGroup>
  );
}

/**
 * In Boro for Mac: one key, made here and handed straight to the app for its notch. It is never
 * shown, and the Mac's earlier key is deleted once the app holds the new one.
 */
function NotchLink({ shell, keys }: { shell: MacShell; keys: ApiKey[] | undefined }) {
  const { t } = useLingui();
  const queries = useSpaceQueries();
  const { withIdentityConfirmation, identityDialog } = useIdentityConfirmation();
  const linked = useShellLinked();
  const name = notchKeyName(shell.device);
  const link = useSave({
    sensitive: true,
    save: async (earlier: ApiKey[], rpc) => {
      const created = await withIdentityConfirmation(() => rpc.apiKeys.create({ name }));
      shell.link(created.key);
      await Promise.allSettled(earlier.map((key) => rpc.apiKeys.revoke({ id: key.id })));
    },
    stale: [queries.apiKeys.list.queryKey()],
    onFailed: (error) => {
      if (!isIdentityConfirmationRequired(error))
        toast.error(errorText(error, t`Could not continue`));
    },
  });
  const mine = (keys ?? []).filter((key) => key.name === name);
  // Boro opens this page with ?connect=notch when the person pressed Connect in the app: the
  // press is not asked for twice. It waits for the list, so this Mac's earlier key is replaced.
  const asked = useRef(new URLSearchParams(window.location.search).get("connect") === "notch");
  const { run } = link;
  useEffect(() => {
    if (!asked.current || !keys || linked) return;
    asked.current = false;
    // A fresh sign-in may be linking the notch this very moment: one key, not two.
    void shellLinkAttempt().then(() => {
      if (!macShell()?.linked) run(keys.filter((key) => key.name === name));
    });
  }, [keys, linked, name, run]);
  return (
    <SettingsRow
      label={<Trans>Hand tasks to your bots from the notch</Trans>}
      description={
        linked ? (
          <Trans>Connected. The key stays in this Mac's Keychain.</Trans>
        ) : (
          <Trans>Boro keeps the key in this Mac's Keychain. It is not shown.</Trans>
        )
      }
      control={
        <Button
          variant={linked ? "secondary" : "default"}
          size="sm"
          disabled={link.pending}
          data-testid="notch-link"
          onClick={() => link.run(mine)}
        >
          {linked ? <Trans>Connect again</Trans> : <Trans>Connect</Trans>}
        </Button>
      }
    >
      {identityDialog}
    </SettingsRow>
  );
}

/** The new key, shown only now: the server keeps a hash. */
function NewKey({ created }: { created: CreatedApiKey }) {
  const { t } = useLingui();
  return (
    <div className="mt-2 space-y-1" data-testid="api-key-created">
      <div className="flex items-center gap-1 rounded-lg bg-muted py-0.5 pr-0.5 pl-2.5">
        <span className="min-w-0 flex-1 break-all font-mono text-label text-foreground/75">
          {created.key}
        </span>
        <CopyButton
          text={created.key}
          iconOnly
          size="icon"
          label={t`Copy key`}
          copiedLabel={t`Copied`}
          className="text-muted-foreground"
        />
      </div>
      <p className="text-body-sm text-muted-foreground">
        <Trans>Copy it now. It won't be shown again.</Trans>
      </p>
    </div>
  );
}
