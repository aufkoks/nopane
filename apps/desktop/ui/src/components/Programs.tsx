"use client";

import { useMemo, useState } from "react";
import { ActionIcon, Button, Modal, Text, Title } from "@mantine/core";
import { IconApps, IconFolderOpen, IconPlus, IconTrash } from "@tabler/icons-react";
import { desktopApi } from "@/api/client";
import { isBrowser, programName } from "@/components/format";
import { useNopane } from "@/components/NopaneProvider";
import { Empty, Row, Section } from "@/components/ui";
import { useI18n } from "@/i18n";
import classes from "./RulesView.module.css";

const RECENT = 6;

/** Programme, die der Nutzer selbst freigegeben hat, mit Auswahl neuer Programme. */
export function Programs() {
  const { config, events, programNames, run } = useNopane();
  const { t } = useI18n();
  const p = t.programs;
  const own = config.exempt_programs;
  const [open, setOpen] = useState(false);
  const recent = useMemo(() => {
    const seen = new Set<string>();
    for (const { process } of events) {
      if (process && !isBrowser(process) && !programNames.has(process) && !own.includes(process)) seen.add(process);
    }
    return [...seen].slice(0, RECENT);
  }, [events, programNames, own]);

  const unblock = async (program: string) => {
    const done = t.settings.unblocked(program.toLowerCase());
    if (await run(() => desktopApi.setProgramExempt(program, true), done)) setOpen(false);
  };
  const choose = async () => {
    const program = await desktopApi.pickProgram();
    if (program) await unblock(program);
  };

  return (
    <>
      <Section title={p.title} hint={p.hint}>
        {own.map((program) => (
          <Row
            key={program}
            title={programName(program, programNames)}
            hint={isBrowser(program) ? p.browser : undefined}
            icon={<IconApps size={24} stroke={1.8} aria-hidden />}
          >
            <ActionIcon
              variant="subtle"
              color="gray"
              size={44}
              aria-label={p.remove(program)}
              onClick={() => run(() => desktopApi.setProgramExempt(program, false), p.removed(program))}
            >
              <IconTrash size={21} />
            </ActionIcon>
          </Row>
        ))}
        {!own.length && <Empty title={p.empty}>{p.emptyHint}</Empty>}
        <div className={classes.addProgram}>
          <Button leftSection={<IconPlus size={19} />} onClick={() => setOpen(true)}>
            {p.add}
          </Button>
        </div>
      </Section>

      <Modal
        opened={open}
        onClose={() => setOpen(false)}
        closeButtonProps={{ "aria-label": t.close }}
        title={<Title order={2}>{p.add}</Title>}
      >
        <Text fw={650}>{p.recent}</Text>
        {recent.length ? (
          recent.map((program) => (
            <div key={program} className={classes.recent}>
              <span>{program}</span>
              <Button onClick={() => unblock(program)}>{t.settings.unblock}</Button>
            </div>
          ))
        ) : (
          <Text c="dimmed" size="sm" my={8}>
            {p.recentNone}
          </Text>
        )}
        <Button fullWidth size="lg" mt={18} variant="filled" leftSection={<IconFolderOpen size={20} />} onClick={choose}>
          {p.choose}
        </Button>
        <Text c="dimmed" size="sm" mt={12}>
          {p.launcher}
        </Text>
      </Modal>
    </>
  );
}
