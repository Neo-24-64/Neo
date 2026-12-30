#include "PortSoleilCharacter.h"

#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/SceneComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/Controller.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"
#include "PortSoleilDrone.h"
#include "PortSoleilGameMode.h"
#include "PortSoleilNPC.h"

APortSoleilCharacter::APortSoleilCharacter()
{
	PrimaryActorTick.bCanEverTick = true;
	GetCharacterMovement()->MaxWalkSpeed = 600.0f;
	GetMesh()->SetHiddenInGame(true);

	FirstPersonCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FirstPersonCamera"));
	FirstPersonCamera->SetupAttachment(RootComponent);
	FirstPersonCamera->SetRelativeLocation(FVector(0.0f, 0.0f, 64.0f));
	FirstPersonCamera->FieldOfView = 90.0f;

	WeaponRoot = CreateDefaultSubobject<USceneComponent>(TEXT("WeaponRoot"));
	WeaponRoot->SetupAttachment(FirstPersonCamera);
	WeaponRoot->SetRelativeLocation(FVector(30.0f, -25.0f, 35.0f));

	GunMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("GunMesh"));
	GunMesh->SetupAttachment(WeaponRoot);
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeAsset.Succeeded())
	{
		GunMesh->SetStaticMesh(CubeAsset.Object);
	}
	GunMesh->SetRelativeLocation(FVector(30.0f, 0.0f, 0.0f));
	GunMesh->SetRelativeScale3D(FVector(0.55f, 0.15f, 0.15f));
	GunMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	Flashlight = CreateDefaultSubobject<USpotLightComponent>(TEXT("Flashlight"));
	Flashlight->SetupAttachment(FirstPersonCamera);
	Flashlight->SetRelativeLocation(FVector(10.0f, 0.0f, 0.0f));
	Flashlight->Intensity = 0.0f;
	Flashlight->InnerConeAngle = 20.0f;
	Flashlight->OuterConeAngle = 35.0f;
	Flashlight->AttenuationRadius = 4000.0f;
}

void APortSoleilCharacter::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	FireCooldown = FMath::Max(0.0f, FireCooldown - DeltaSeconds);
}

void APortSoleilCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	check(PlayerInputComponent);
	PlayerInputComponent->BindAxis("MoveForward", this, &APortSoleilCharacter::MoveForward);
	PlayerInputComponent->BindAxis("MoveRight", this, &APortSoleilCharacter::MoveRight);
	PlayerInputComponent->BindAxis("Turn", this, &APortSoleilCharacter::Turn);
	PlayerInputComponent->BindAxis("LookUp", this, &APortSoleilCharacter::LookUp);
	PlayerInputComponent->BindAction("Jump", IE_Pressed, this, &ACharacter::Jump);
	PlayerInputComponent->BindAction("Fire", IE_Pressed, this, &APortSoleilCharacter::Fire);
	PlayerInputComponent->BindAction("Interact", IE_Pressed, this, &APortSoleilCharacter::Interact);
	PlayerInputComponent->BindAction("Reload", IE_Pressed, this, &APortSoleilCharacter::Reload);
	PlayerInputComponent->BindAction("Flashlight", IE_Pressed, this, &APortSoleilCharacter::ToggleFlashlight);
}

void APortSoleilCharacter::MoveForward(float Value)
{
	AddMovementInput(GetActorForwardVector(), Value);
}

void APortSoleilCharacter::MoveRight(float Value)
{
	AddMovementInput(GetActorRightVector(), Value);
}

void APortSoleilCharacter::Turn(float Value)
{
	AddControllerYawInput(Value);
}

void APortSoleilCharacter::LookUp(float Value)
{
	AddControllerPitchInput(Value);
}

void APortSoleilCharacter::Fire()
{
	if (FireCooldown > 0.0f)
	{
		return;
	}
	if (Ammo <= 0)
	{
		Reload();
		return;
	}
	FireCooldown = 0.15f;
	--Ammo;
	const FVector Start = FirstPersonCamera->GetComponentLocation();
	const FVector End = Start + FirstPersonCamera->GetForwardVector() * 10000.0f;
	FHitResult Hit;
	FCollisionQueryParams Params;
	Params.AddIgnoredActor(this);
	if (GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility, Params))
	{
		if (APortSoleilDrone* Drone = Cast<APortSoleilDrone>(Hit.GetActor()))
		{
			Drone->TakeDamage(34.0f);
		}
		else if (APortSoleilNPC* NPC = Cast<APortSoleilNPC>(Hit.GetActor()))
		{
			NPC->TakeDamage(34.0f);
		}
	}
}

void APortSoleilCharacter::Interact()
{
	if (APortSoleilGameMode* GameMode = Cast<APortSoleilGameMode>(UGameplayStatics::GetGameMode(this)))
	{
		GameMode->Interact(this);
	}
}

void APortSoleilCharacter::Reload()
{
	Ammo = 24;
}

void APortSoleilCharacter::ToggleFlashlight()
{
	bFlashlightOn = !bFlashlightOn;
	Flashlight->Intensity = bFlashlightOn ? 5000.0f : 0.0f;
}

void APortSoleilCharacter::ReceiveDamage(float Amount)
{
	Health = FMath::Max(0.0f, Health - Amount);
	if (Health <= 0.0f)
	{
		Health = 100.0f;
		SetActorLocation(FVector(-16500.0f, 800.0f, 100.0f));
	}
}
