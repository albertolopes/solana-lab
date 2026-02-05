import { type FC } from 'react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

export const WalletConnectButton: FC = () => {
    return (
        <WalletMultiButton className="!bg-purple-600 hover:!bg-purple-700 transition-colors" />
    );
};
