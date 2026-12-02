import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { AuthenticatedUser } from './types';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  usuario: AuthenticatedUser;
}

const REFRESH_TOKEN_BYTES = 40;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(email: string, senha: string): Promise<AuthTokens> {
    const usuario = await this.usersService.findByEmail(email);
    if (!usuario || !usuario.ativo) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaValida) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const { refreshTokenId: _refreshTokenId, ...tokens } = await this.issueTokens(usuario);
    return tokens;
  }

  async refresh(refreshTokenRaw: string): Promise<AuthTokens> {
    const tokenHash = this.hashToken(refreshTokenRaw);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { usuario: true },
    });

    if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }

    if (!existing.usuario.ativo) {
      throw new UnauthorizedException('Usuário inválido ou inativo');
    }

    const { refreshTokenId, ...tokens } = await this.issueTokens(existing.usuario);

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date(), replacedBy: refreshTokenId },
    });

    return tokens;
  }

  async logout(refreshTokenRaw: string): Promise<void> {
    const tokenHash = this.hashToken(refreshTokenRaw);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(usuario: Usuario): Promise<AuthTokens & { refreshTokenId: string }> {
    const authUsuario: AuthenticatedUser = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      oficinaId: usuario.oficinaId,
    };

    const accessTtlSeconds = Number(this.configService.get<string>('JWT_ACCESS_TTL_SECONDS', '900'));
    const accessToken = await this.jwtService.signAsync(
      { sub: usuario.id },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: accessTtlSeconds,
      },
    );

    const refreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    const refreshTtlDays = Number(this.configService.get<string>('JWT_REFRESH_TTL_DAYS', '30'));
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    const refreshTokenRecord = await this.prisma.refreshToken.create({
      data: {
        usuarioId: usuario.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
      },
    });

    return { accessToken, refreshToken, usuario: authUsuario, refreshTokenId: refreshTokenRecord.id };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
