import { PagesUrls } from '@/enums/pagesUrls.enum';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { formSchema, FormSearcherAddressHome } from '../constants';
import { getAddressOsmId } from '@/utils/getAddressOsmId.util';
import { type NominatimEntity } from '@/modules/addresses';

export const useSearcherAddressHome = () => {
  const [open, setOpen] = useState(false);
  const { push } = useRouter();

  const form = useForm<FormSearcherAddressHome>({
    resolver: zodResolver(formSchema),
  });

  const { control, reset, setValue } = form;
  const address_text = useWatch({ control, name: 'address_text' });

  const onSelect = (item: NominatimEntity) => {
    const osmId = getAddressOsmId({ osm_type: item.osm_type, osm_id: String(item.osm_id) });

    setOpen(false);
    reset();
    push(PagesUrls.ADDRESS_DETAILS.replace(':osmId', osmId));
  };

  const handleClear = () => {
    setValue('address_text', '');
    setOpen(false);
  };

  return {
    open,
    setOpen,
    queryValue: address_text,
    handleClear,
    form,
    onSelect,
  };
};
