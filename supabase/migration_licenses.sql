-- =====================================================================
-- TABLE & FONCTIONS POUR LA CLÉ D'ACTIVATION & VERROUILLAGE D'APPAREIL
-- À exécuter dans l'éditeur SQL de Supabase (SQL Editor)
-- =====================================================================

create table if not exists public.app_licenses (
  id uuid primary key default gen_random_uuid(),
  license_key text unique not null,          -- Le code que vous choisissez librement
  label text default '',                     -- Ex: "Téléphone Professionnel"
  device_id text default null,               -- Rempli automatiquement lors du 1er déverrouillage
  device_name text default null,             -- Ex: "Android (Chrome) - 390x844"
  is_active boolean not null default true,   -- true = actif / false = suspendu
  first_activated_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index pour recherche rapide
create index if not exists app_licenses_key_idx on public.app_licenses (upper(trim(license_key)));
create index if not exists app_licenses_device_idx on public.app_licenses (device_id);

-- Trigger updated_at
drop trigger if exists trg_app_licenses_updated on public.app_licenses;
create trigger trg_app_licenses_updated before insert or update on public.app_licenses
  for each row execute function public.set_updated_at();

-- RPC : Vérification et liaison de la licence à l'appareil
create or replace function public.verify_and_bind_device(
  p_license_key text,
  p_device_id text,
  p_device_name text default ''
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_lic record;
  v_norm_key text;
begin
  v_norm_key := upper(trim(coalesce(p_license_key, '')));
  
  if v_norm_key = '' then
    return jsonb_build_object('success', false, 'error', 'empty_key', 'message', 'Veuillez saisir une clé valide.');
  end if;

  if trim(coalesce(p_device_id, '')) = '' then
    return jsonb_build_object('success', false, 'error', 'empty_device', 'message', 'Identifiant appareil invalide.');
  end if;

  select * into v_lic
  from public.app_licenses
  where upper(trim(license_key)) = v_norm_key;

  if not found then
    return jsonb_build_object('success', false, 'error', 'invalid_key', 'message', 'Clé d’activation introuvable.');
  end if;

  if not v_lic.is_active then
    return jsonb_build_object('success', false, 'error', 'revoked_key', 'message', 'Cette clé d’activation a été suspendue.');
  end if;

  -- Cas 1 : Premier enregistrement (clé vierge)
  if v_lic.device_id is null or v_lic.device_id = '' then
    update public.app_licenses
    set device_id = p_device_id,
        device_name = coalesce(nullif(p_device_name, ''), device_name),
        first_activated_at = now(),
        last_seen_at = now(),
        updated_at = now()
    where id = v_lic.id;

    return jsonb_build_object(
      'success', true,
      'key', v_lic.license_key,
      'label', v_lic.label,
      'first_activation', true
    );
  end if;

  -- Cas 2 : L'appareil correspond à celui enregistré
  if v_lic.device_id = p_device_id then
    update public.app_licenses
    set last_seen_at = now(),
        updated_at = now()
    where id = v_lic.id;

    return jsonb_build_object(
      'success', true,
      'key', v_lic.license_key,
      'label', v_lic.label,
      'first_activation', false
    );
  end if;

  -- Cas 3 : Tentative sur un autre appareil
  return jsonb_build_object(
    'success', false,
    'error', 'device_mismatch',
    'message', 'Cette clé est déjà verrouillée sur un autre appareil.'
  );
end;
$$;

-- RPC : Vérification silencieuse de statut
create or replace function public.check_device_status(
  p_device_id text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_lic record;
begin
  if trim(coalesce(p_device_id, '')) = '' then
    return jsonb_build_object('active', false);
  end if;

  select * into v_lic
  from public.app_licenses
  where device_id = p_device_id;

  if not found or not v_lic.is_active then
    return jsonb_build_object('active', false);
  end if;

  update public.app_licenses set last_seen_at = now() where id = v_lic.id;
  return jsonb_build_object('active', true, 'label', v_lic.label);
end;
$$;

-- Permissions pour l'application
grant execute on function public.verify_and_bind_device(text, text, text) to anon, authenticated;
grant execute on function public.check_device_status(text) to anon, authenticated;

-- Insertion de votre clé d'activation (ex: AURA-PRO-2026)
-- Vous pouvez la modifier ou ajouter d'autres lignes à tout moment dans Supabase Table Editor
insert into public.app_licenses (license_key, label)
values ('AURA-PRO-2026', 'Téléphone Professionnel')
on conflict (license_key) do nothing;
