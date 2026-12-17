import { useEffect, useRef } from 'react';

export default function DishDetailsDialog({ dish, onClose, onAdd, icon }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  return (
    <dialog ref={dialogRef} className="restora-dish-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="restora-dish-dialog-inner">
        <button type="button" className="restora-dish-dialog-close" onClick={onClose} aria-label="Затвори подробностите">✕</button>
        {dish.imageUrl ? (
          <img className="restora-dish-dialog-image" src={dish.imageUrl} alt={dish.name} />
        ) : (
          <div className="restora-dish-dialog-icon" aria-hidden="true">{icon}</div>
        )}
        <span className="restora-tablet-kicker">{dish.category}</span>
        <h2>{dish.name}</h2>
        <p>{dish.description || 'Няма добавено описание.'}</p>
        <dl className="restora-dish-dialog-facts">
          <div><dt>Цена</dt><dd>{dish.price.toFixed(2)} €</dd></div>
          <div><dt>Приготвяне</dt><dd>Около {dish.preparationMinutes} мин.</dd></div>
          <div><dt>Наличност</dt><dd>{dish.isAvailable ? 'Налично' : 'Изчерпано'}</dd></div>
        </dl>
        <button type="button" className="restora-tablet-add restora-dish-dialog-add"
          disabled={!dish.isAvailable}
          onClick={() => { onAdd(dish); onClose(); }}>
          {dish.isAvailable ? '+ Добави към поръчката' : 'Временно изчерпано'}
        </button>
      </div>
    </dialog>
  );
}
