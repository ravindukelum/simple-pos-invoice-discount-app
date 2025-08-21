import React, { useState } from 'react';
import { Modal, InputField, FormButtons } from './Modal';
import { ValidationUtils } from '../utils/validation';
import { Partner, uid } from '../types';

interface AddPartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (partner: Partner) => void;
  existingPartners: Partner[];
}

const AddPartnerModal: React.FC<AddPartnerModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  existingPartners
}) => {
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    const nameValidation = ValidationUtils.validateRequired(name, 'Partner name');
    if (!nameValidation.isValid) {
      newErrors.name = nameValidation.error!;
    } else if (existingPartners.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      newErrors.name = 'Partner name already exists';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const newPartner: Partner = {
        id: uid('p'),
        name: name.trim()
      };
      onAdd(newPartner);
      handleClose();
    } catch (error) {
      console.error('Error adding partner:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setName('');
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Partner">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <InputField
          label="Partner Name"
          value={name}
          onChange={setName}
          placeholder="Enter partner name"
          required
          error={errors.name}
        />
        
        <FormButtons
          onCancel={handleClose}
          onSubmit={handleSubmit}
          submitLabel="Add Partner"
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
};

export default AddPartnerModal;