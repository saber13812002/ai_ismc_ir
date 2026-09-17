type GirihBackdropProps = {
  className?: string;
};

export function GirihBackdrop({ className }: GirihBackdropProps) {
  const classes = ["girih-backdrop", "bg-girih-subtle"];
  if (className) classes.push(className);

  return <div aria-hidden="true" className={classes.join(" ")} />;
}
