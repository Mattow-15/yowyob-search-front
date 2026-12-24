/** Bouton de déconnexion : ferme la session du site et celle de YowAuth. */
import { Button } from '@/components/ui/button';

type LogoutButtonProps = Omit<React.ComponentProps<typeof Button>, 'type' | 'onClick'>;

export function LogoutButton({ children = 'Déconnexion', ...buttonProps }: LogoutButtonProps) {
  // Un formulaire, et non un lien : une déconnexion ne doit pas partir d'un simple préchargement.
  return (
    <form action="/api/auth/sso/logout" method="post" className={buttonProps.fullWidth ? 'w-full' : undefined}>
      <Button variant="outline" {...buttonProps} type="submit">
        {children}
      </Button>
    </form>
  );
}
